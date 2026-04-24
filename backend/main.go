package main

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"github.com/golang-jwt/jwt/v5"
	"gorm.io/gorm"
)

var jwtSecret = []byte("hasim-dover-phase3-secret")

type User struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	Username  string    `json:"username" gorm:"uniqueIndex;size:64;not null"`
	CreatedAt time.Time `json:"createdAt" gorm:"autoCreateTime"`
}

type Hasim struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	UserID      uint      `json:"userId" gorm:"index"`
	Isim        string    `json:"isim" binding:"required"`
	Yas         int       `json:"yas" binding:"required,min=18,max=99"`
	Yetenek     string    `json:"yetenek" binding:"required"`
	Konum       string    `json:"konum" binding:"required"`
	Uzaklik     string    `json:"uzaklik" binding:"required"`
	Aciklama    string    `json:"aciklama" binding:"required"`
	Gorsel      string    `json:"gorsel" binding:"required"`
	OlusturmaAt time.Time `json:"olusturmaAt" gorm:"autoCreateTime"`
}

type AksiyonRequest struct {
	HasimID uint   `json:"hasimId" binding:"required"`
	Karar   string `json:"karar" binding:"required,oneof=dov bagisla"`
}

type AksiyonLog struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	UserID      uint      `json:"userId" gorm:"index"`
	HasimID     uint      `json:"hasimId"`
	Hasim       Hasim     `json:"hasim" gorm:"foreignKey:HasimID"`
	Karar       string    `json:"karar"`
	KayitTarihi time.Time `json:"kayitTarihi" gorm:"autoCreateTime"`
}

type LoginRequest struct {
	Username string `json:"username" binding:"required"`
}

var db *gorm.DB

func main() {
	var err error
	db, err = gorm.Open(sqlite.Open("hasimlar.db"), &gorm.Config{})
	if err != nil {
		panic(err)
	}

	if err := db.AutoMigrate(&User{}, &Hasim{}, &AksiyonLog{}); err != nil {
		panic(err)
	}

	r := gin.Default()

	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	})

	api := r.Group("/api")
	{
		api.POST("/login", postLogin)

		authenticated := api.Group("/")
		authenticated.Use(authMiddleware())
		{
			authenticated.GET("/hasimlar", getHasimlar)
			authenticated.POST("/hasimlar", postHasim)
			authenticated.POST("/aksiyon", postAksiyon)
			authenticated.GET("/aksiyonlar", getAksiyonlar)
		}
	}

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	if err := r.Run(":8080"); err != nil {
		panic(err)
	}
}

func postLogin(c *gin.Context) {
	var input LoginRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	username := strings.TrimSpace(input.Username)
	if username == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "username bos olamaz"})
		return
	}

	var user User
	err := db.Where("username = ?", username).First(&user).Error
	if err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Kullanici sorgulanamadi"})
			return
		}

		user = User{Username: username}
		if createErr := db.Create(&user).Error; createErr != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Kullanici olusturulamadi"})
			return
		}
	}

	claims := jwt.MapClaims{
		"sub":      user.ID,
		"username": user.Username,
		"exp":      time.Now().Add(72 * time.Hour).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, signErr := token.SignedString(jwtSecret)
	if signErr != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Token olusturulamadi"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"token": tokenString,
		"user":  user,
	})
}

func authMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if !strings.HasPrefix(authHeader, "Bearer ") {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Yetkisiz erisim"})
			c.Abort()
			return
		}

		tokenString := strings.TrimPrefix(authHeader, "Bearer ")
		token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, errors.New("gecersiz imzalama metodu")
			}
			return jwtSecret, nil
		})
		if err != nil || !token.Valid {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Token gecersiz"})
			c.Abort()
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Token claim okunamadi"})
			c.Abort()
			return
		}

		rawSub, ok := claims["sub"]
		if !ok {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Token subject eksik"})
			c.Abort()
			return
		}

		subFloat, ok := rawSub.(float64)
		if !ok {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Token subject gecersiz"})
			c.Abort()
			return
		}

		c.Set("userID", uint(subFloat))
		c.Next()
	}
}

func getUserID(c *gin.Context) (uint, bool) {
	userIDRaw, ok := c.Get("userID")
	if !ok {
		return 0, false
	}

	userID, ok := userIDRaw.(uint)
	if !ok {
		return 0, false
	}

	return userID, true
}

func getHasimlar(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Kullanici bilgisi okunamadi"})
		return
	}

	var hasimlar []Hasim
	if err := db.Where("user_id = ?", userID).Order("olusturma_at desc").Find(&hasimlar).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Hasimlar getirilemedi"})
		return
	}

	c.JSON(http.StatusOK, hasimlar)
}

func postHasim(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Kullanici bilgisi okunamadi"})
		return
	}

	var input Hasim
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	input.UserID = userID

	if err := db.Create(&input).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Hasim kaydedilemedi"})
		return
	}

	c.JSON(http.StatusCreated, input)
}

func postAksiyon(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Kullanici bilgisi okunamadi"})
		return
	}

	var input AksiyonRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var hasim Hasim
	if err := db.Where("id = ? AND user_id = ?", input.HasimID, userID).First(&hasim).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Hasim bulunamadi"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Hasim kontrol edilemedi"})
		return
	}

	kayit := AksiyonLog{
		UserID:  userID,
		HasimID: input.HasimID,
		Karar:   input.Karar,
	}

	if err := db.Create(&kayit).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Aksiyon kaydedilemedi"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Aksiyon kaydedildi",
		"data":    kayit,
	})
}

func getAksiyonlar(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Kullanici bilgisi okunamadi"})
		return
	}

	limit := 10
	offset := 0
	karar := c.Query("karar")

	if rawLimit := c.Query("limit"); rawLimit != "" {
		parsedLimit, err := strconv.Atoi(rawLimit)
		if err == nil && parsedLimit > 0 {
			limit = parsedLimit
		}
	}

	if rawOffset := c.Query("offset"); rawOffset != "" {
		parsedOffset, err := strconv.Atoi(rawOffset)
		if err == nil && parsedOffset >= 0 {
			offset = parsedOffset
		}
	}

	if karar != "" && karar != "dov" && karar != "bagisla" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "karar parametresi dov veya bagisla olmali"})
		return
	}

	var aksiyonlar []AksiyonLog
	query := db.Preload("Hasim").Where("user_id = ?", userID).Order("kayit_tarihi desc").Limit(limit).Offset(offset)
	if karar != "" {
		query = query.Where("karar = ?", karar)
	}

	if err := query.Find(&aksiyonlar).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Aksiyonlar getirilemedi"})
		return
	}

	c.JSON(http.StatusOK, aksiyonlar)
}
