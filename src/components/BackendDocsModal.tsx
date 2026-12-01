import React, { useState } from 'react';
import { 
  X, 
  Server, 
  Database, 
  ShieldCheck, 
  Key, 
  FileCode, 
  Copy, 
  Check, 
  Terminal,
  Layers,
  Lock
} from 'lucide-react';

interface BackendDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackendDocsModal: React.FC<BackendDocsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'schema' | 'connection' | 'repository' | 'jwt' | 'encryption' | 'docker'>('schema');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (code: string, key: string) => {
    navigator.clipboard.writeText(code);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const CODE_SNIPPETS = {
    schema: {
      title: '1. Rancangan Skema Database (schema.sql - PostgreSQL Port 5432 / NeonDB)',
      description: 'Struktur tabel teroptimasi dengan tipe data UUID, index komposit, serta kolom terenkripsi untuk data sensitif.',
      code: `-- ==============================================================
-- DATABASE SCHEMA: JastipGo Enterprise
-- Target: PostgreSQL 15+ / NeonDB (Port: 5432, SSL: require)
-- Proteksi: Indexing optimal, ENUM status, encrypted sensitive columns
-- ==============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Tabel Users & Authentication
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(50) DEFAULT 'buyer' CHECK (role IN ('admin_jastiper', 'buyer')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

-- 2. ENUM Tipe Status Jastip
CREATE TYPE jastip_status_enum AS ENUM (
    'OPEN_PO', 
    'PURCHASED', 
    'SHIPPED_INTL', 
    'CUSTOMS', 
    'LOCAL_TRANSIT', 
    'COMPLETED', 
    'CANCELLED'
);

-- 3. Tabel Utama Pesanan Titipan (Jastip Orders)
CREATE TABLE jastip_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_code VARCHAR(50) UNIQUE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    item_name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    origin_country VARCHAR(100) NOT NULL,
    store_name VARCHAR(200) NOT NULL,
    
    -- Mata uang & Finansial
    original_currency VARCHAR(10) NOT NULL,
    original_price NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    exchange_rate NUMERIC(15, 4) NOT NULL DEFAULT 1.0000,
    price_in_idr BIGINT NOT NULL DEFAULT 0,
    jastip_fee BIGINT NOT NULL DEFAULT 0,
    tax_estimate BIGINT NOT NULL DEFAULT 0,
    total_price_idr BIGINT NOT NULL DEFAULT 0,
    quantity INT NOT NULL DEFAULT 1,
    weight_grams INT DEFAULT 0,
    
    -- Data Sensitif Pemesan (Enkripsi AES-256 di Level Aplikasi)
    customer_name VARCHAR(150) NOT NULL,
    customer_phone_enc TEXT NOT NULL,       -- Ciphertext base64
    customer_address_enc TEXT NOT NULL,     -- Ciphertext base64
    identity_hash VARCHAR(255),             -- Hash pencarian cepat
    
    -- Logistik & Pelacakan
    status jastip_status_enum DEFAULT 'OPEN_PO',
    tracking_number VARCHAR(100),
    notes TEXT,
    image_url TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing untuk query cepat dan skalabilitas tinggi
CREATE INDEX idx_jastip_status ON jastip_orders(status);
CREATE INDEX idx_jastip_country ON jastip_orders(origin_country);
CREATE INDEX idx_jastip_created_at ON jastip_orders(created_at DESC);`
    },

    connection: {
      title: '2. Koneksi Database NeonDB / PostgreSQL (database/connection.go)',
      description: 'Menggunakan driver pgx / standard lib database/sql dengan connection pool dan TLS/SSL require untuk keamanan jaringan.',
      code: `package database

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
)

var DB *sql.DB

// InitDB menginisialisasi pool koneksi ke PostgreSQL / NeonDB pada port 5432
func InitDB() *sql.DB {
	// Format DSN NeonDB: postgres://user:password@ep-xyz.neondb.tech:5432/jastipdb?sslmode=require
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		host := os.Getenv("DB_HOST") // misal: localhost atau neon host
		port := os.Getenv("DB_PORT") // 5432
		user := os.Getenv("DB_USER")
		pass := os.Getenv("DB_PASSWORD")
		name := os.Getenv("DB_NAME")
		ssl := os.Getenv("DB_SSLMODE") // require untuk NeonDB

		dsn = fmt.Sprintf("postgres://%s:%s@%s:%s/%s?sslmode=%s", user, pass, host, port, name, ssl)
	}

	var err error
	DB, err = sql.Open("pgx", dsn)
	if err != nil {
		log.Fatalf("Gagal membuka koneksi database: %v", err)
	}

	// Konfigurasi Connection Pool untuk Performa & Skalabilitas Tinggi
	DB.SetMaxOpenConns(25)                 // Maksimum koneksi aktif
	DB.SetMaxIdleConns(10)                 // Koneksi standby
	DB.SetConnMaxLifetime(15 * time.Minute) // Daur hidup koneksi
	DB.SetConnMaxIdleTime(5 * time.Minute)

	if err := DB.Ping(); err != nil {
		log.Fatalf("Database ping gagal (Periksa Port 5432 / Kredensial NeonDB): %v", err)
	}

	log.Println("✅ Terhubung dengan aman ke database PostgreSQL/NeonDB!")
	return DB
}`
    },

    repository: {
      title: '3. Repositori CRUD Aman dari SQL Injection (repository/jastip_repo.go)',
      description: 'Menjamin 100% perlindungan dari SQL Injection menggunakan Prepared Statements dengan parameter placeholder ($1, $2, dst).',
      code: `package repository

import (
	"context"
	"database/sql"
	"time"
)

type JastipRepository struct {
	db *sql.DB
}

func NewJastipRepository(db *sql.DB) *JastipRepository {
	return &JastipRepository{db: db}
}

// CreateJastip: Menggunakan Prepared Statement ($1, $2, ...) Mencegah SQL Injection
func (r *JastipRepository) CreateJastip(ctx context.Context, item *JastipItem) error {
	query := \`
		INSERT INTO jastip_orders (
			order_code, item_name, category, origin_country, store_name,
			original_currency, original_price, exchange_rate, price_in_idr,
			jastip_fee, tax_estimate, total_price_idr, quantity, weight_grams,
			customer_name, customer_phone_enc, customer_address_enc,
			status, tracking_number, notes, image_url, created_at, updated_at
		) VALUES (
			$1, $2, $3, $4, $5, 
			$6, $7, $8, $9, 
			$10, $11, $12, $13, $14, 
			$15, $16, $17, 
			$18, $19, $20, $21, $22, $23
		) RETURNING id
	\`

	now := time.Now()
	// Eksekusi dengan QueryRowContext (Driver PostgreSQL meng-escape seluruh input secara aman)
	err := r.db.QueryRowContext(ctx, query,
		item.OrderCode, item.ItemName, item.Category, item.OriginCountry, item.StoreName,
		item.OriginalCurrency, item.OriginalPrice, item.ExchangeRate, item.PriceInIdr,
		item.JastipFee, item.TaxEstimate, item.TotalPriceIdr, item.Quantity, item.WeightGrams,
		item.CustomerName, item.CustomerPhoneEnc, item.CustomerAddressEnc,
		item.Status, item.TrackingNumber, item.Notes, item.ImageUrl, now, now,
	).Scan(&item.ID)

	return err
}

// UpdateJastip: Edit data dengan validasi parameter yang aman
func (r *JastipRepository) UpdateJastip(ctx context.Context, id string, item *JastipItem) error {
	query := \`
		UPDATE jastip_orders SET 
			item_name = $1, category = $2, origin_country = $3, store_name = $4,
			original_price = $5, exchange_rate = $6, price_in_idr = $7,
			jastip_fee = $8, tax_estimate = $9, total_price_idr = $10,
			quantity = $11, weight_grams = $12, status = $13,
			tracking_number = $14, notes = $15, updated_at = $16
		WHERE id = $17
	\`

	_, err := r.db.ExecContext(ctx, query,
		item.ItemName, item.Category, item.OriginCountry, item.StoreName,
		item.OriginalPrice, item.ExchangeRate, item.PriceInIdr,
		item.JastipFee, item.TaxEstimate, item.TotalPriceIdr,
		item.Quantity, item.WeightGrams, item.Status,
		item.TrackingNumber, item.Notes, time.Now(), id,
	)
	return err
}

// DeleteJastip: Hapus data aman dengan parameter ID tunggal
func (r *JastipRepository) DeleteJastip(ctx context.Context, id string) error {
	query := \`DELETE FROM jastip_orders WHERE id = $1\`
	_, err := r.db.ExecContext(ctx, query, id)
	return err
}`
    },

    jwt: {
      title: '4. Autentikasi JWT & Middleware (middleware/jwt_auth.go)',
      description: 'Menerapkan verifikasi JWT Bearer Token pada router Golang Fiber/Gin untuk melindungi endpoint API.',
      code: `package middleware

import (
	"errors"
	"os"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
)

type JWTClaims struct {
	UserID string \`json:"sub"\`
	Email  string \`json:"email"\`
	Name   string \`json:"name"\`
	Role   string \`json:"role"\`
	jwt.RegisteredClaims
}

var jwtSecret = []byte(os.Getenv("JWT_SECRET_KEY"))

// GenerateJWT: Membuat Token Baru Saat Login Berhasil
func GenerateJWT(userID, email, name, role string) (string, error) {
	claims := JWTClaims{
		UserID: userID,
		Email:  email,
		Name:   name,
		Role:   role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			Issuer:    "jastipgo-api",
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecret)
}

// ProtectedMiddleware: Memverifikasi Header Authorization: Bearer <token>
func ProtectedMiddleware() fiber.Handler {
	return func(c *fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if authHeader == "" || !strings.HasPrefix(authHeader, "Bearer ") {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "Akses ditolak: Bearer Token JWT diperlukan",
			})
		}

		tokenString := strings.TrimPrefix(authHeader, "Bearer ")
		claims := &JWTClaims{}

		token, err := jwt.ParseWithClaims(tokenString, claims, func(t *jwt.Token) (interface{}, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, errors.New("metode signing token tidak valid")
			}
			return jwtSecret, nil
		})

		if err != nil || !token.Valid {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "Token JWT kadaluarsa atau tidak sah",
			})
		}

		// Simpan klaim user ke dalam context request
		c.Locals("user_id", claims.UserID)
		c.Locals("user_role", claims.Role)

		return c.Next()
	}
}`
    },

    encryption: {
      title: '5. Enkripsi Data Sensitif AES-256-GCM (utils/encryption.go)',
      description: 'Mengamankan nomor telepon, nomor rekening, dan alamat pembeli sebelum masuk ke tabel PostgreSQL.',
      code: `package utils

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"io"
	"os"
)

// Dapatkan Kunci Rahasia AES 32-byte dari Environment Variable
func getEncryptionKey() []byte {
	key := os.Getenv("DATA_ENCRYPTION_KEY")
	if len(key) < 32 {
		// Fallback 32-byte key untuk mode lokal demo
		return []byte("jastipgo-aes-256-secretkey-32b!!")
	}
	return []byte(key[:32])
}

// EncryptString: Mengenkripsi teks mentah menjadi ciphertext Base64 dengan AES-256-GCM
func EncryptString(plainText string) (string, error) {
	key := getEncryptionKey()
	block, err := aes.NewCipher(key)
	if err != nil {
		return "", err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}

	nonce := make([]byte, gcm.NonceSize())
	if _, err = io.ReadFull(rand.Reader, nonce); err != nil {
		return "", err
	}

	cipherText := gcm.Seal(nonce, nonce, []byte(plainText), nil)
	return base64.StdEncoding.EncodeToString(cipherText), nil
}

// DecryptString: Mendekripsi ciphertext kembali ke format teks terbaca
func DecryptString(cryptoText string) (string, error) {
	key := getEncryptionKey()
	data, err := base64.StdEncoding.DecodeString(cryptoText)
	if err != nil {
		return "", err
	}

	block, err := aes.NewCipher(key)
	if err != nil {
		return "", err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}

	nonceSize := gcm.NonceSize()
	if len(data) < nonceSize {
		return "", errors.New("ciphertext terlalu pendek")
	}

	nonce, ciphertext := data[:nonceSize], data[nonceSize:]
	plainText, err := gcm.Open(nil, nonce, ciphertext, nil)
	if err != nil {
		return "", err
	}

	return string(plainText), nil
}`
    },

    docker: {
      title: '6. Dockerfile & Docker-Compose (docker-compose.yml)',
      description: 'Konfigurasi deployment Docker untuk container Golang API dan integrasi port 5432 PostgreSQL / NeonDB.',
      code: `# ==============================================================
# Docker Compose: JastipGo Fullstack Microservice
# ==============================================================
version: '3.8'

services:
  # 1. Backend Golang Service
  jastip-backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: jastipgo_api
    restart: always
    ports:
      - "8080:8080"
    environment:
      - PORT=8080
      - DB_HOST=postgres_db # Atau endpoint ep-xyz.neondb.tech
      - DB_PORT=5432
      - DB_USER=jastip_admin
      - DB_PASSWORD=SecretStrongPass2026!
      - DB_NAME=jastip_db
      - DB_SSLMODE=disable # Gunakan require bila menghubungkan ke neondb.com
      - JWT_SECRET_KEY=super-secret-jwt-key-for-jastip-2026
      - DATA_ENCRYPTION_KEY=jastipgo-aes-256-secretkey-32b!!
    depends_on:
      - postgres_db

  # 2. Database PostgreSQL Container (Port 5432)
  # Catatan: Bila menggunakan NeonDB (Cloud Serverless), service ini dapat di-skip
  postgres_db:
    image: postgres:15-alpine
    container_name: jastipgo_postgres
    restart: always
    environment:
      POSTGRES_USER: jastip_admin
      POSTGRES_PASSWORD: SecretStrongPass2026!
      POSTGRES_DB: jastip_db
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql

volumes:
  pgdata:
    driver: local`
    }
  };

  const currentSnippet = CODE_SNIPPETS[activeTab];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="relative glass-modal rounded-3xl max-w-4xl w-full overflow-hidden my-4 max-h-[92vh] flex flex-col">
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/85 to-transparent pointer-events-none z-10" />
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/15 flex items-center justify-between bg-slate-950/90 backdrop-blur-xl text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-base sm:text-lg">Arsitektur Backend Golang + PostgreSQL</h3>
                <span className="text-[10px] font-mono uppercase bg-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-400/20">
                  Port 5432 & NeonDB Ready
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Dokumentasi kode terstruktur siap salin ke Visual Studio Code untuk sidang tugas akhir.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-xl bg-white/10 hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-1 p-2 bg-white/50 backdrop-blur-md border-b border-white/60 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab('schema')}
            className={`px-3 py-2 rounded-xl font-semibold flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer ${
              activeTab === 'schema' ? 'bg-white/95 text-indigo-700 shadow-xs border border-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>1. Skema DB (SQL)</span>
          </button>

          <button
            onClick={() => setActiveTab('connection')}
            className={`px-3 py-2 rounded-xl font-semibold flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer ${
              activeTab === 'connection' ? 'bg-white/95 text-indigo-700 shadow-xs border border-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>2. Koneksi 5432 (Go)</span>
          </button>

          <button
            onClick={() => setActiveTab('repository')}
            className={`px-3 py-2 rounded-xl font-semibold flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer ${
              activeTab === 'repository' ? 'bg-white/95 text-indigo-700 shadow-xs border border-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>3. Anti SQL Injection</span>
          </button>

          <button
            onClick={() => setActiveTab('jwt')}
            className={`px-3 py-2 rounded-xl font-semibold flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer ${
              activeTab === 'jwt' ? 'bg-white/95 text-indigo-700 shadow-xs border border-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>4. JWT Middleware</span>
          </button>

          <button
            onClick={() => setActiveTab('encryption')}
            className={`px-3 py-2 rounded-xl font-semibold flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer ${
              activeTab === 'encryption' ? 'bg-white/95 text-indigo-700 shadow-xs border border-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>5. Enkripsi AES-256</span>
          </button>

          <button
            onClick={() => setActiveTab('docker')}
            className={`px-3 py-2 rounded-xl font-semibold flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer ${
              activeTab === 'docker' ? 'bg-white/95 text-indigo-700 shadow-xs border border-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>6. Docker Compose</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4 bg-white/35 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                {currentSnippet.title}
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                {currentSnippet.description}
              </p>
            </div>
            <button
              onClick={() => handleCopy(currentSnippet.code, activeTab)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 text-white text-xs font-semibold flex items-center space-x-1.5 shrink-0 transition-all shadow-xs cursor-pointer"
            >
              {copiedKey === activeTab ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Kode</span>
                </>
              )}
            </button>
          </div>

          {/* Code Viewer */}
          <div className="relative rounded-2xl bg-slate-950/95 border border-slate-800 overflow-hidden shadow-inner">
            <div className="flex items-center justify-between px-4 py-2 bg-slate-900/80 border-b border-slate-800 text-[11px] text-slate-400 font-mono">
              <span>{activeTab === 'schema' ? 'database/schema.sql' : activeTab === 'docker' ? 'docker-compose.yml' : `${activeTab}.go`}</span>
              <span className="text-emerald-400">UTF-8 &bull; Ready for VS Code</span>
            </div>
            <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed select-all">
              {currentSnippet.code}
            </pre>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-white/60 flex items-center justify-between bg-white/50 backdrop-blur-md text-xs">
          <div className="text-slate-600">
            Tech stack: <strong>Golang</strong> + <strong>PostgreSQL 5432</strong> (NeonDB) + <strong>Docker</strong> + <strong>React</strong>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/75 hover:bg-white text-slate-800 border border-white/80 font-bold rounded-xl transition-colors cursor-pointer"
          >
            Tutup Dokumentasi
          </button>
        </div>
      </div>
    </div>
  );
};
