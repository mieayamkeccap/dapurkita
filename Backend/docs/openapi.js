// Spesifikasi OpenAPI untuk seluruh API MasakanSunda.
//
// Ditulis sebagai modul JavaScript, bukan anotasi swagger-jsdoc di tiap file
// route. Alasannya: swagger-jsdoc memindai berkas lewat glob relatif terhadap
// working directory saat runtime, sedangkan di Vercel working directory fungsi
// berbeda dari struktur repo. Modul yang di-require seperti ini pasti ikut
// terbundel, dan komentar JavaScript bisa menjelaskan keanehan yang tidak muat
// di JSON (mis. kenapa harga dikirim sebagai teks).
//
// Sumber isinya adalah kode yang benar-benar ada di repo: routes/*.js untuk
// method, path, dan role; controllers/*.js untuk body, validasi, kode status,
// dan bentuk response. Kalau controller berubah, berkas ini yang ikut diubah.

const packageJson = require('../package.json');

// ---------------------------------------------------------------
// PEMBANTU: response error berulang
// ---------------------------------------------------------------

// Semua endpoint memakai bentuk error yang sama: { success: false, message }.
// Dikumpulkan di sini supaya tiap operasi cukup menyebut kodenya.
const errorResponse = (description, contohPesan) => ({
  description,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/ErrorResponse' },
      example: { success: false, message: contohPesan }
    }
  }
});

const unauthorized = errorResponse(
  'Token tidak ada, tidak valid, atau sudah kedaluwarsa',
  'Token tidak ditemukan. Silakan login.'
);

const forbidden = errorResponse(
  'Token valid tetapi role tidak berhak',
  'Anda tidak memiliki akses ke fitur ini'
);

const serverError = errorResponse(
  'Terjadi kesalahan tak terduga di server',
  'Terjadi kesalahan pada server'
);

// Header Authorization untuk endpoint yang butuh login.
const security = [{ bearerAuth: [] }];

// Parameter path bernama `name` bertipe integer.
const idParam = (name, description) => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'integer' },
  example: 1
});

// ---------------------------------------------------------------
// SPESIFIKASI
// ---------------------------------------------------------------

module.exports = {
  openapi: '3.0.3',

  info: {
    title: 'MasakanSunda API',
    version: packageJson.version,
    description: [
      'REST API aplikasi pemesanan makanan MasakanSunda (Node.js + Express + MySQL).',
      '',
      '**Cara memakai halaman ini**',
      '',
      '1. Jalankan `POST /api/auth/login` dengan akun di bawah, lalu salin `data.token`.',
      '2. Klik tombol **Authorize** di kanan atas, tempel token tersebut.',
      '3. Endpoint yang butuh login sekarang bisa dicoba langsung dari sini.',
      '',
      'Akun uji (diambil dari berkas sql/seed_deploy.sql):',
      '',
      '| Role | Email | Password |',
      '|---|---|---|',
      '| admin | admin@gmail.com | admin123 |',
      '| customer | eros@gmail.com | eros123 |',
      '',
      '**Tiga hal yang perlu diketahui saat membaca respons**',
      '',
      '- Semua respons berupa JSON dengan penanda `success`, ditambah `message` dan/atau `data`.',
      '- Kolom `DECIMAL` dari MySQL (harga, subtotal, total) dikirim sebagai **teks**',
      '  (`"24000.00"`), bukan angka. Frontend mengubahnya ke angka sebelum dihitung.',
      '- Endpoint dengan role `customer` menolak admin, dan sebaliknya, dengan kode 403.'
    ].join('\n')
  },

  // URL relatif: satu berkas ini berlaku untuk localhost maupun domain Vercel.
  servers: [{ url: '/', description: 'Server yang sedang melayani halaman ini' }],

  tags: [
    { name: 'Auth', description: 'Registrasi, login, dan profil pengguna' },
    { name: 'Kategori', description: 'Kategori menu' },
    { name: 'Produk', description: 'Menu yang dijual, termasuk upload foto' },
    { name: 'Pesanan', description: 'Pembuatan dan pelacakan pesanan' },
    { name: 'Pembayaran', description: 'Konfirmasi transfer dan verifikasi admin' },
    { name: 'Dashboard', description: 'Ringkasan dan laporan untuk admin' },
    { name: 'Alamat', description: 'Alamat pengiriman milik customer' },
    { name: 'Favorit', description: 'Produk favorit milik customer' }
  ],

  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'Token dari `POST /api/auth/login`. Berlaku 1 hari. ' +
          'Dikirim sebagai header `Authorization: Bearer <token>`.'
      }
    },

    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Terjadi kesalahan pada server' }
        }
      },

      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          name: { type: 'string', example: 'Eros Wasis' },
          email: { type: 'string', example: 'eros@gmail.com' },
          phone: { type: 'string', nullable: true, example: '081234567891' },
          role: { type: 'string', enum: ['admin', 'customer'], example: 'customer' },
          created_at: { type: 'string', format: 'date-time' }
        }
      },

      // Password tidak pernah muncul di respons mana pun. Yang dikembalikan
      // login hanya token + data user tanpa kolom password.
      LoginResult: {
        type: 'object',
        properties: {
          token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
          user: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 2 },
              name: { type: 'string', example: 'Eros Wasis' },
              email: { type: 'string', example: 'eros@gmail.com' },
              phone: { type: 'string', nullable: true, example: '081234567891' },
              role: { type: 'string', enum: ['admin', 'customer'], example: 'customer' }
            }
          }
        }
      },

      Category: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Nasi' },
          description: { type: 'string', nullable: true, example: 'Menu berbahan dasar nasi' },
          created_at: { type: 'string', format: 'date-time' }
        }
      },

      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 16 },
          category_id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Ayam Geprek' },
          description: { type: 'string', nullable: true },
          // Sengaja string: mysql2 mengirim kolom DECIMAL apa adanya, bukan angka.
          price: {
            type: 'string',
            description: 'Harga dari MySQL DECIMAL, dikirim sebagai teks (contoh "24000.00")',
            example: '24000.00'
          },
          image_url: {
            type: 'string',
            nullable: true,
            example: 'https://res.cloudinary.com/contoh/image/upload/masakansunda/products/ayam.jpg'
          },
          is_available: {
            type: 'integer',
            enum: [0, 1],
            description: '1 = tersedia, 0 = sedang habis',
            example: 1
          },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
          category_name: {
            type: 'string',
            nullable: true,
            description: 'Hasil LEFT JOIN ke tabel categories',
            example: 'Nasi'
          }
        }
      },

      OrderItem: {
        type: 'object',
        properties: {
          product_id: { type: 'integer', example: 1 },
          product_name: { type: 'string', example: 'Ayam Balado' },
          quantity: { type: 'integer', example: 2 },
          price: { type: 'string', example: '24000.00' },
          subtotal: { type: 'string', example: '48000.00' }
        }
      },

      Order: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 27 },
          user_id: { type: 'integer', example: 2 },
          order_code: { type: 'string', example: 'DK-1764721234567-482' },
          delivery_method: { type: 'string', enum: ['pickup', 'delivery'], example: 'delivery' },
          order_type: { type: 'string', enum: ['asap', 'scheduled'], example: 'asap' },
          scheduled_at: { type: 'string', format: 'date-time', nullable: true },
          recipient_name: { type: 'string', example: 'Eros Wasis' },
          recipient_phone: { type: 'string', example: '081234567891' },
          delivery_address: { type: 'string', nullable: true },
          notes: { type: 'string', nullable: true, example: 'Sambal dipisah' },
          subtotal: { type: 'string', example: '48000.00' },
          delivery_fee: { type: 'string', example: '5000.00' },
          total_amount: { type: 'string', example: '53000.00' },
          order_status: {
            type: 'string',
            enum: [
              'pending',
              'confirmed',
              'preparing',
              'ready',
              'on_delivery',
              'completed',
              'cancelled'
            ],
            example: 'pending'
          },
          created_at: { type: 'string', format: 'date-time' },
          customer_name: {
            type: 'string',
            description: 'Hanya ada di respons admin (GET /api/orders)',
            example: 'Eros Wasis'
          },
          payment_method: { type: 'string', enum: ['cash', 'transfer'], example: 'transfer' },
          payment_status: {
            type: 'string',
            enum: ['pending', 'awaiting_verification', 'paid', 'rejected'],
            example: 'paid'
          },
          paid_at: { type: 'string', format: 'date-time', nullable: true },
          items: {
            type: 'array',
            description: 'Hanya ada di GET /api/orders dan GET /api/orders/{id}',
            items: { $ref: '#/components/schemas/OrderItem' }
          }
        }
      },

      Payment: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 17 },
          order_id: { type: 'integer', example: 27 },
          payment_method: { type: 'string', enum: ['cash', 'transfer'], example: 'transfer' },
          payment_status: {
            type: 'string',
            enum: ['pending', 'awaiting_verification', 'paid', 'rejected'],
            example: 'paid'
          },
          paid_at: { type: 'string', format: 'date-time', nullable: true },
          created_at: { type: 'string', format: 'date-time' }
        }
      },

      Address: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          label: { type: 'string', example: 'Rumah' },
          address: { type: 'string', example: 'Jl. Contoh No. 1, Bandung' },
          is_primary: { type: 'integer', enum: [0, 1], example: 1 },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' }
        }
      },

      DashboardSummary: {
        type: 'object',
        properties: {
          total_orders: { type: 'integer', example: 26 },
          pending_orders: { type: 'integer', example: 2 },
          preparing_orders: { type: 'integer', example: 1 },
          completed_orders: { type: 'integer', example: 18 },
          total_revenue: {
            type: 'number',
            description:
              'SUM(total_amount) pesanan yang bukan cancelled. Angka, bukan teks, ' +
              'karena dikonversi Number() di controller.',
            example: 1245000
          }
        }
      },

      DailyOrder: {
        type: 'object',
        properties: {
          tanggal: { type: 'string', example: '2026-11-28' },
          hari: { type: 'string', example: 'Sabtu' },
          jumlah: { type: 'integer', example: 3 }
        }
      },

      TopProduct: {
        type: 'object',
        properties: {
          product_id: { type: 'integer', example: 1 },
          product_name: { type: 'string', example: 'Ayam Balado' },
          total_sold: { type: 'integer', example: 24 }
        }
      },

      ProductSalesCategory: {
        type: 'object',
        properties: {
          category_id: { type: 'integer', example: 1 },
          category_name: { type: 'string', example: 'Nasi' },
          products: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                product_id: { type: 'integer', example: 1 },
                product_name: { type: 'string', example: 'Ayam Balado' },
                total: { type: 'integer', example: 24 },
                harian: {
                  type: 'array',
                  description: 'Selalu 7 entri, tanggal sama untuk semua produk',
                  items: { $ref: '#/components/schemas/DailyOrder' }
                }
              }
            }
          }
        }
      }
    }
  },

  paths: {
    // ============================================================
    // HEALTH CHECK
    // ============================================================
    '/': {
      get: {
        tags: ['Auth'],
        summary: 'Cek server hidup',
        description: 'Tidak butuh login. Dipakai untuk memastikan API berjalan.',
        responses: {
          200: {
            description: 'Server berjalan',
            content: {
              'application/json': {
                example: { success: true, message: 'MasakanSunda API berhasil berjalan!' }
              }
            }
          }
        }
      }
    },

    // ============================================================
    // AUTH
    // ============================================================
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Daftar akun customer baru',
        description:
          'Role selalu `customer`, tidak bisa dipilih dari body. ' +
          'Password di-hash bcrypt (cost 10) sebelum disimpan.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Budi' },
                  email: { type: 'string', example: 'budi@gmail.com' },
                  password: { type: 'string', minLength: 6, example: 'rahasia123' },
                  phone: { type: 'string', nullable: true, example: '081234567890' }
                }
              }
            }
          }
        },
        responses: {
          201: {
            description: 'Registrasi berhasil',
            content: {
              'application/json': {
                example: { success: true, message: 'Registrasi berhasil' }
              }
            }
          },
          400: errorResponse(
            'Field wajib kosong, password kurang dari 6 karakter, atau format email salah',
            'Password minimal 6 karakter'
          ),
          409: errorResponse('Email sudah terdaftar', 'Email sudah terdaftar'),
          500: serverError
        }
      }
    },

    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login dan dapatkan token JWT',
        description: 'Token berlaku 1 hari dan dipakai di header Authorization endpoint lain.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'eros@gmail.com' },
                  password: { type: 'string', example: 'eros123' }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Login berhasil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Login berhasil' },
                    data: { $ref: '#/components/schemas/LoginResult' }
                  }
                }
              }
            }
          },
          400: errorResponse('Email atau password kosong', 'Email dan password wajib diisi'),
          401: errorResponse('Email tidak ditemukan atau password salah', 'Email atau password salah'),
          500: serverError
        }
      }
    },

    '/api/auth/profile': {
      get: {
        tags: ['Auth'],
        summary: 'Ambil profil pengguna yang sedang login',
        description:
          'Dipakai halaman Pengaturan supaya nama dan telepon dibaca dari database, ' +
          'bukan dari salinan di perangkat.',
        security,
        responses: {
          200: {
            description: 'Profil berhasil diambil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/User' }
                  }
                }
              }
            }
          },
          401: unauthorized,
          404: errorResponse('Pengguna tidak ditemukan', 'Pengguna tidak ditemukan'),
          500: serverError
        }
      },
      put: {
        tags: ['Auth'],
        summary: 'Ubah nama dan telepon sendiri',
        description:
          'Email tidak bisa diubah karena dipakai untuk login dan punya aturan UNIQUE.',
        security,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Eros Wasis' },
                  phone: { type: 'string', nullable: true, example: '081234567891' }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Profil berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Profil berhasil diperbarui' },
                    data: { $ref: '#/components/schemas/User' }
                  }
                }
              }
            }
          },
          400: errorResponse('Nama kosong', 'Nama wajib diisi'),
          401: unauthorized,
          404: errorResponse('Pengguna tidak ditemukan', 'Pengguna tidak ditemukan'),
          500: serverError
        }
      }
    },

    // ============================================================
    // KATEGORI
    // ============================================================
    '/api/categories': {
      get: {
        tags: ['Kategori'],
        summary: 'Daftar semua kategori',
        description: 'Urut dari id terbesar. Tidak butuh login.',
        responses: {
          200: {
            description: 'Daftar kategori berhasil diambil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Daftar kategori berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Category' }
                    }
                  }
                }
              }
            }
          },
          500: serverError
        }
      },
      post: {
        tags: ['Kategori'],
        summary: 'Tambah kategori (admin)',
        security,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Lauk' },
                  description: { type: 'string', nullable: true, example: 'Tambahan lauk' }
                }
              }
            }
          }
        },
        responses: {
          201: {
            description: 'Kategori berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Kategori berhasil ditambahkan' },
                    data: {
                      type: 'object',
                      properties: {
                        id: { type: 'integer', example: 8 },
                        name: { type: 'string', example: 'Lauk' },
                        description: { type: 'string', nullable: true }
                      }
                    }
                  }
                }
              }
            }
          },
          400: errorResponse('Nama kategori kosong', 'Nama kategori wajib diisi'),
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/categories/{id}': {
      parameters: [idParam('id', 'ID kategori')],
      get: {
        tags: ['Kategori'],
        summary: 'Detail satu kategori',
        responses: {
          200: {
            description: 'Detail kategori',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/Category' }
                  }
                }
              }
            }
          },
          404: errorResponse('Kategori tidak ada', 'Kategori tidak ditemukan'),
          500: serverError
        }
      },
      put: {
        tags: ['Kategori'],
        summary: 'Ubah kategori (admin)',
        security,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Lauk Pauk' },
                  description: { type: 'string', nullable: true }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Kategori berhasil diperbarui',
            content: {
              'application/json': {
                example: { success: true, message: 'Kategori berhasil diperbarui' }
              }
            }
          },
          400: errorResponse('Nama kategori kosong', 'Nama kategori wajib diisi'),
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Kategori tidak ada', 'Kategori tidak ditemukan'),
          500: serverError
        }
      },
      delete: {
        tags: ['Kategori'],
        summary: 'Hapus kategori (admin)',
        description: 'Ditolak kalau masih ada produk yang memakai kategori ini.',
        security,
        responses: {
          200: {
            description: 'Kategori berhasil dihapus',
            content: {
              'application/json': {
                example: { success: true, message: 'Kategori berhasil dihapus' }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Kategori tidak ada', 'Kategori tidak ditemukan'),
          409: errorResponse(
            'Masih dipakai produk',
            'Kategori tidak bisa dihapus karena masih digunakan produk'
          ),
          500: serverError
        }
      }
    },

    // ============================================================
    // PRODUK
    // ============================================================
    '/api/products': {
      get: {
        tags: ['Produk'],
        summary: 'Daftar semua produk',
        description:
          'Tidak ada filter: produk dengan is_available = 0 tetap ikut dikirim, ' +
          'frontend yang menyaring sendiri. Di-LEFT JOIN dengan categories supaya ' +
          'produk tanpa kategori tidak hilang.',
        responses: {
          200: {
            description: 'Daftar produk berhasil diambil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Daftar produk berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Product' }
                    }
                  }
                }
              }
            }
          },
          500: serverError
        }
      },
      post: {
        tags: ['Produk'],
        summary: 'Tambah produk (admin)',
        description:
          'Memakai multipart/form-data karena ada berkas gambar. Gambar diunggah ke ' +
          'Cloudinary; yang masuk database hanya URL-nya.',
        security,
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['image', 'category_id', 'name', 'price'],
                properties: {
                  image: {
                    type: 'string',
                    format: 'binary',
                    description: 'JPG, PNG, atau WEBP. Maksimal 5 MB.'
                  },
                  category_id: { type: 'integer', example: 1 },
                  name: { type: 'string', example: 'Ayam Balado' },
                  description: { type: 'string', nullable: true, example: 'Pedas khas Sunda' },
                  price: { type: 'number', minimum: 0, example: 24000 },
                  is_available: {
                    type: 'integer',
                    enum: [0, 1],
                    default: 1,
                    description: 'Kalau tidak dikirim, dianggap 1 (tersedia).'
                  }
                }
              }
            }
          }
        },
        responses: {
          201: {
            description: 'Produk berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Produk berhasil ditambahkan' },
                    data: { $ref: '#/components/schemas/Product' }
                  }
                }
              }
            }
          },
          400: errorResponse(
            'Field wajib kosong, harga tidak valid, gambar tidak ada, format salah, atau lebih dari 5 MB',
            'Gambar produk wajib diupload'
          ),
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Kategori tidak ditemukan', 'Kategori tidak ditemukan'),
          502: errorResponse(
            'Upload ke Cloudinary gagal (kredensial, kuota, atau jaringan)',
            'Gagal mengunggah gambar ke Cloudinary. Periksa konfigurasi penyimpanan.'
          ),
          500: serverError
        }
      }
    },

    '/api/products/{id}': {
      parameters: [idParam('id', 'ID produk')],
      get: {
        tags: ['Produk'],
        summary: 'Detail satu produk',
        responses: {
          200: {
            description: 'Detail produk',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/Product' }
                  }
                }
              }
            }
          },
          404: errorResponse('Produk tidak ada', 'Produk tidak ditemukan'),
          500: serverError
        }
      },
      put: {
        tags: ['Produk'],
        summary: 'Ubah produk (admin)',
        description:
          'Field sama dengan POST, tetapi `image` opsional. Kalau tidak dikirim, ' +
          'image_url lama dipertahankan — begitu juga is_available.',
        security,
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['category_id', 'name', 'price'],
                properties: {
                  image: {
                    type: 'string',
                    format: 'binary',
                    description: 'Opsional. Kalau dikosongkan, gambar lama dipakai.'
                  },
                  category_id: { type: 'integer', example: 1 },
                  name: { type: 'string', example: 'Ayam Balado Spesial' },
                  description: { type: 'string', nullable: true },
                  price: { type: 'number', minimum: 0, example: 25000 },
                  is_available: { type: 'integer', enum: [0, 1] }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Produk berhasil diperbarui',
            content: {
              'application/json': {
                example: { success: true, message: 'Produk berhasil diperbarui' }
              }
            }
          },
          400: errorResponse('Field wajib kosong atau harga tidak valid', 'Harga harus berupa angka dan tidak boleh negatif'),
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Produk atau kategori tidak ditemukan', 'Produk tidak ditemukan'),
          502: errorResponse('Upload ke Cloudinary gagal', 'Gagal mengunggah gambar ke Cloudinary. Periksa konfigurasi penyimpanan.'),
          500: serverError
        }
      },
      delete: {
        tags: ['Produk'],
        summary: 'Hapus produk (admin)',
        description: 'Ditolak kalau produk sudah pernah dipakai di order_items.',
        security,
        responses: {
          200: {
            description: 'Produk berhasil dihapus',
            content: {
              'application/json': {
                example: { success: true, message: 'Produk berhasil dihapus' }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Produk tidak ada', 'Produk tidak ditemukan'),
          409: errorResponse('Produk dipakai di pesanan', 'Produk masih digunakan dalam pesanan'),
          500: serverError
        }
      }
    },

    // ============================================================
    // PESANAN
    // ============================================================
    '/api/orders': {
      get: {
        tags: ['Pesanan'],
        summary: 'Semua pesanan (admin)',
        description:
          'Menyertakan customer_name, status pembayaran, dan items[] tiap pesanan. ' +
          'Daftar item diambil sekali untuk semua pesanan, bukan satu query per pesanan.',
        security,
        responses: {
          200: {
            description: 'Semua pesanan berhasil diambil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Semua pesanan berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Order' }
                    }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      },
      post: {
        tags: ['Pesanan'],
        summary: 'Buat pesanan baru (customer)',
        description: [
          'Satu transaksi database: orders, order_items, dan payments disimpan sekaligus.',
          '',
          'Harga tiap produk dibaca ulang dari tabel products dengan `FOR UPDATE`, bukan ' +
            'dari body, jadi harga tidak bisa dimanipulasi dari client.',
          '',
          'Ongkir flat Rp5.000 untuk `delivery`; `pickup` tidak kena ongkir. ' +
            'Pembayaran hanya `transfer` dan dicatat lunas saat pesanan dibuat.'
        ].join('\n'),
        security,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: [
                  'items',
                  'delivery_method',
                  'order_type',
                  'recipient_name',
                  'recipient_phone',
                  'payment_method'
                ],
                properties: {
                  items: {
                    type: 'array',
                    minItems: 1,
                    items: {
                      type: 'object',
                      required: ['product_id', 'quantity'],
                      properties: {
                        product_id: { type: 'integer', example: 1 },
                        quantity: { type: 'integer', minimum: 1, example: 2 }
                      }
                    }
                  },
                  delivery_method: {
                    type: 'string',
                    enum: ['pickup', 'delivery'],
                    example: 'delivery'
                  },
                  order_type: {
                    type: 'string',
                    enum: ['asap', 'scheduled'],
                    example: 'asap'
                  },
                  scheduled_at: {
                    type: 'string',
                    format: 'date-time',
                    nullable: true,
                    description: 'Wajib kalau order_type = scheduled',
                    example: '2026-12-05 12:00:00'
                  },
                  recipient_name: { type: 'string', example: 'Eros Wasis' },
                  recipient_phone: { type: 'string', example: '081234567891' },
                  delivery_address: {
                    type: 'string',
                    nullable: true,
                    description: 'Wajib kalau delivery_method = delivery'
                  },
                  notes: { type: 'string', nullable: true, example: 'Sambal dipisah' },
                  payment_method: {
                    type: 'string',
                    enum: ['transfer'],
                    description: 'Satu-satunya nilai yang diterima',
                    example: 'transfer'
                  }
                }
              },
              example: {
                items: [{ product_id: 1, quantity: 2 }],
                delivery_method: 'delivery',
                order_type: 'asap',
                recipient_name: 'Eros Wasis',
                recipient_phone: '081234567891',
                delivery_address: 'Jl. Contoh No. 1, Bandung',
                notes: 'Sambal dipisah',
                payment_method: 'transfer'
              }
            }
          }
        },
        responses: {
          201: {
            description: 'Pesanan berhasil dibuat',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Pesanan berhasil dibuat' },
                    data: {
                      type: 'object',
                      properties: {
                        // Angka (bukan teks) karena dihitung di JavaScript.
                        order_id: { type: 'integer', example: 27 },
                        order_code: { type: 'string', example: 'DK-1764721234567-482' },
                        subtotal: { type: 'number', example: 48000 },
                        delivery_fee: { type: 'number', example: 5000 },
                        total_amount: { type: 'number', example: 53000 },
                        order_status: { type: 'string', example: 'pending' },
                        payment_method: { type: 'string', example: 'transfer' },
                        payment_status: { type: 'string', example: 'paid' }
                      }
                    }
                  }
                }
              }
            }
          },
          400: errorResponse(
            'Validasi gagal: items kosong, metode tidak valid, produk tidak tersedia, ' +
              'alamat/jadwal tidak diisi, atau payment_method bukan transfer',
            'Pesanan harus memiliki minimal satu produk'
          ),
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/orders/my-orders': {
      get: {
        tags: ['Pesanan'],
        summary: 'Riwayat pesanan sendiri (customer)',
        description: 'orders.* + payment_method + payment_status, urut dari id terbesar.',
        security,
        responses: {
          200: {
            description: 'Riwayat pesanan berhasil diambil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Riwayat pesanan berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Order' }
                    }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/orders/{id}': {
      parameters: [idParam('id', 'ID pesanan')],
      get: {
        tags: ['Pesanan'],
        summary: 'Detail pesanan beserta itemnya',
        description:
          'Customer hanya bisa membuka pesanannya sendiri. Pesanan milik orang lain ' +
          'dijawab 404, bukan 403, supaya keberadaannya tidak bisa ditebak.',
        security,
        responses: {
          200: {
            description: 'Detail pesanan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/Order' }
                  }
                }
              }
            }
          },
          401: unauthorized,
          404: errorResponse('Pesanan tidak ada atau milik pengguna lain', 'Pesanan tidak ditemukan'),
          500: serverError
        }
      }
    },

    '/api/orders/{id}/status': {
      parameters: [idParam('id', 'ID pesanan')],
      put: {
        tags: ['Pesanan'],
        summary: 'Ubah status pesanan (admin)',
        description: [
          'Perpindahan status dibatasi:',
          '',
          '| Dari | Boleh menjadi |',
          '|---|---|',
          '| pending | confirmed, cancelled |',
          '| confirmed | preparing, cancelled |',
          '| preparing | ready |',
          '| ready | on_delivery, completed |',
          '| on_delivery | completed |',
          '| completed | — (final) |',
          '| cancelled | — (final) |',
          '',
          'Status `on_delivery` hanya untuk delivery, dan pesanan delivery tidak boleh ' +
            'langsung `completed` dari `ready` (harus lewat on_delivery).'
        ].join('\n'),
        security,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['order_status'],
                properties: {
                  order_status: {
                    type: 'string',
                    enum: [
                      'confirmed',
                      'preparing',
                      'ready',
                      'on_delivery',
                      'completed',
                      'cancelled'
                    ],
                    example: 'confirmed'
                  }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Status berhasil diperbarui',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Status pesanan berhasil diperbarui' },
                    data: {
                      type: 'object',
                      properties: {
                        order_id: { type: 'integer', example: 27 },
                        previous_status: { type: 'string', example: 'pending' },
                        order_status: { type: 'string', example: 'confirmed' }
                      }
                    }
                  }
                }
              }
            }
          },
          400: errorResponse(
            'Status tidak valid, transisi tidak diizinkan, atau aturan delivery dilanggar',
            'Perubahan status pesanan tidak diperbolehkan'
          ),
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Pesanan tidak ada', 'Pesanan tidak ditemukan'),
          500: serverError
        }
      }
    },

    '/api/orders/{id}/selesai': {
      parameters: [idParam('id', 'ID pesanan')],
      put: {
        tags: ['Pesanan'],
        summary: 'Tandai pesanan sendiri selesai (customer)',
        description:
          'Boleh dari confirmed, preparing, ready, atau on_delivery. Pesanan yang masih ' +
          'pending ditolak karena belum dikonfirmasi admin; status final juga ditolak.',
        security,
        responses: {
          200: {
            description: 'Pesanan ditandai selesai',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Pesanan ditandai selesai' },
                    data: {
                      type: 'object',
                      properties: {
                        order_id: { type: 'integer', example: 27 },
                        previous_status: { type: 'string', example: 'ready' },
                        order_status: { type: 'string', example: 'completed' }
                      }
                    }
                  }
                }
              }
            }
          },
          400: errorResponse(
            'Pesanan masih pending atau statusnya sudah final',
            'Pesanan belum dikonfirmasi admin'
          ),
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Pesanan tidak ada atau milik pengguna lain', 'Pesanan tidak ditemukan'),
          500: serverError
        }
      }
    },

    // ============================================================
    // PEMBAYARAN
    // ============================================================
    '/api/payments/{orderId}': {
      parameters: [idParam('orderId', 'ID pesanan (bukan ID pembayaran)')],
      get: {
        tags: ['Pembayaran'],
        summary: 'Status pembayaran pesanan sendiri (customer)',
        security,
        responses: {
          200: {
            description: 'Status pembayaran',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/Payment' }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Pembayaran tidak ada atau bukan milik pengguna ini', 'Pembayaran tidak ditemukan'),
          500: serverError
        }
      }
    },

    '/api/payments/{orderId}/confirm-transfer': {
      parameters: [idParam('orderId', 'ID pesanan')],
      post: {
        tags: ['Pembayaran'],
        summary: 'Konfirmasi sudah transfer (customer)',
        description:
          'Mengubah payment_status menjadi `awaiting_verification`. Hanya untuk ' +
          'transfer yang statusnya masih pending atau rejected.',
        security,
        responses: {
          200: {
            description: 'Konfirmasi terkirim',
            content: {
              'application/json': {
                example: {
                  success: true,
                  message: 'Konfirmasi transfer berhasil dikirim. Menunggu pemeriksaan admin.'
                }
              }
            }
          },
          400: errorResponse(
            'Bukan pembayaran transfer, atau statusnya sudah tidak bisa dikonfirmasi',
            'Konfirmasi transfer tidak dapat dilakukan lagi'
          ),
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Pesanan tidak ada atau milik pengguna lain', 'Pesanan tidak ditemukan'),
          500: serverError
        }
      }
    },

    '/api/payments/{orderId}/verify': {
      parameters: [idParam('orderId', 'ID pesanan')],
      put: {
        tags: ['Pembayaran'],
        summary: 'Verifikasi atau tolak pembayaran (admin)',
        description:
          'Saat `paid`, paid_at diisi waktu sekarang. Untuk transfer, verifikasi hanya ' +
          'bisa dilakukan setelah customer mengirim konfirmasi (awaiting_verification).',
        security,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['payment_status'],
                properties: {
                  payment_status: {
                    type: 'string',
                    enum: ['paid', 'rejected'],
                    example: 'paid'
                  }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Pembayaran diproses',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Pembayaran berhasil diverifikasi' },
                    data: {
                      type: 'object',
                      properties: {
                        order_id: { type: 'integer', example: 27 },
                        payment_status: { type: 'string', example: 'paid' }
                      }
                    }
                  }
                }
              }
            }
          },
          400: errorResponse(
            'Status tidak valid, sudah lunas, atau customer belum mengirim konfirmasi',
            'Customer belum mengirim konfirmasi transfer'
          ),
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Data pembayaran tidak ada', 'Data pembayaran tidak ditemukan'),
          500: serverError
        }
      }
    },

    // ============================================================
    // DASHBOARD (admin)
    // ============================================================
    '/api/dashboard/summary': {
      get: {
        tags: ['Dashboard'],
        summary: 'Ringkasan pesanan dan pendapatan (admin)',
        security,
        responses: {
          200: {
            description: 'Ringkasan dashboard',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Ringkasan dashboard berhasil diambil' },
                    data: { $ref: '#/components/schemas/DashboardSummary' }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/dashboard/daily-orders': {
      get: {
        tags: ['Dashboard'],
        summary: 'Jumlah pesanan 7 hari terakhir (admin)',
        description:
          'Selalu berisi 7 entri, termasuk hari yang jumlahnya 0. Pesanan cancelled ' +
          'tidak dihitung.',
        security,
        responses: {
          200: {
            description: 'Data grafik pesanan harian',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Data grafik penjualan berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/DailyOrder' }
                    }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/dashboard/top-products': {
      get: {
        tags: ['Dashboard'],
        summary: '5 produk terlaris (admin)',
        description: 'Berdasarkan SUM(quantity); pesanan cancelled tidak dihitung.',
        security,
        responses: {
          200: {
            description: 'Produk terlaris',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Produk terlaris berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/TopProduct' }
                    }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/dashboard/product-sales': {
      get: {
        tags: ['Dashboard'],
        summary: 'Penjualan per produk per kategori, 7 hari (admin)',
        description:
          'Produk yang belum pernah terjual tetap ikut dengan nilai 0, karena LEFT JOIN. ' +
          'Syarat tanggal dan status ada di klausa ON, bukan WHERE, supaya produk tanpa ' +
          'penjualan tidak terbuang.',
        security,
        responses: {
          200: {
            description: 'Penjualan per produk',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Penjualan per produk berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/ProductSalesCategory' }
                    }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    // ============================================================
    // ALAMAT (customer)
    // ============================================================
    '/api/addresses': {
      get: {
        tags: ['Alamat'],
        summary: 'Daftar alamat sendiri (customer)',
        description: 'Urut is_primary DESC, id ASC — alamat utama selalu paling atas.',
        security,
        responses: {
          200: {
            description: 'Daftar alamat berhasil diambil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Daftar alamat berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Address' }
                    }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      },
      post: {
        tags: ['Alamat'],
        summary: 'Tambah alamat (customer)',
        description: 'Alamat pertama milik seorang user otomatis menjadi alamat utama.',
        security,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['label', 'address'],
                properties: {
                  label: { type: 'string', maxLength: 50, example: 'Rumah' },
                  address: { type: 'string', example: 'Jl. Contoh No. 1, Bandung' }
                }
              }
            }
          }
        },
        responses: {
          201: {
            description: 'Alamat berhasil ditambahkan',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Alamat berhasil ditambahkan' },
                    data: {
                      type: 'object',
                      properties: {
                        id: { type: 'integer', example: 3 },
                        label: { type: 'string', example: 'Rumah' },
                        address: { type: 'string', example: 'Jl. Contoh No. 1, Bandung' },
                        is_primary: { type: 'integer', enum: [0, 1], example: 0 }
                      }
                    }
                  }
                }
              }
            }
          },
          400: errorResponse('Label atau alamat kosong', 'Label alamat wajib diisi'),
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/addresses/{id}': {
      parameters: [idParam('id', 'ID alamat')],
      put: {
        tags: ['Alamat'],
        summary: 'Ubah label dan isi alamat (customer)',
        description:
          'Hanya alamat milik sendiri. Id milik user lain dijawab 404, bukan 403, ' +
          'supaya keberadaan alamat orang lain tidak bisa ditebak.',
        security,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['label', 'address'],
                properties: {
                  label: { type: 'string', maxLength: 50, example: 'Kantor' },
                  address: { type: 'string', example: 'Jl. Contoh No. 2, Bandung' }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Alamat berhasil diperbarui',
            content: {
              'application/json': {
                example: { success: true, message: 'Alamat berhasil diperbarui' }
              }
            }
          },
          400: errorResponse('Label atau alamat kosong', 'Alamat wajib diisi'),
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Alamat tidak ada atau milik pengguna lain', 'Alamat tidak ditemukan'),
          500: serverError
        }
      },
      delete: {
        tags: ['Alamat'],
        summary: 'Hapus alamat (customer)',
        description:
          'Kalau yang dihapus alamat utama, alamat tersisa dengan id terkecil otomatis ' +
          'naik menjadi utama — dalam satu transaksi.',
        security,
        responses: {
          200: {
            description: 'Alamat berhasil dihapus',
            content: {
              'application/json': {
                example: { success: true, message: 'Alamat berhasil dihapus' }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Alamat tidak ada atau milik pengguna lain', 'Alamat tidak ditemukan'),
          500: serverError
        }
      }
    },

    '/api/addresses/{id}/utama': {
      parameters: [idParam('id', 'ID alamat yang akan dijadikan utama')],
      put: {
        tags: ['Alamat'],
        summary: 'Jadikan alamat utama (customer)',
        description:
          'Dua baris berubah bersama — yang lama jadi 0, yang dipilih jadi 1 — ' +
          'sehingga dibungkus transaksi.',
        security,
        responses: {
          200: {
            description: 'Alamat utama diatur',
            content: {
              'application/json': {
                example: { success: true, message: 'Alamat utama berhasil diatur' }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Alamat tidak ada atau milik pengguna lain', 'Alamat tidak ditemukan'),
          500: serverError
        }
      }
    },

    // ============================================================
    // FAVORIT (customer)
    // ============================================================
    '/api/favorites': {
      get: {
        tags: ['Favorit'],
        summary: 'Daftar produk favorit (customer)',
        description:
          'Bentuk datanya disamakan dengan GET /api/products (products.* + category_name) ' +
          'supaya frontend memakai model produk yang sama. Urut dari favorit terbaru.',
        security,
        responses: {
          200: {
            description: 'Daftar favorit berhasil diambil',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Daftar favorit berhasil diambil' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Product' }
                    }
                  }
                }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/favorites/ids': {
      get: {
        tags: ['Favorit'],
        summary: 'Hanya id produk favorit (customer)',
        description:
          'Dipakai detail produk untuk menentukan ikon hati tanpa mengunduh seluruh ' +
          'data produk. Route ini didaftarkan sebelum /:productId supaya "ids" tidak ' +
          'tertangkap sebagai id produk.',
        security,
        responses: {
          200: {
            description: 'Daftar id favorit',
            content: {
              'application/json': {
                example: { success: true, data: [1, 3, 16] }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          500: serverError
        }
      }
    },

    '/api/favorites/{productId}': {
      parameters: [idParam('productId', 'ID produk')],
      post: {
        tags: ['Favorit'],
        summary: 'Tambah produk ke favorit (customer)',
        description:
          'Ditolak kalau produk sudah ada di favorit. Tabel favorites punya UNIQUE ' +
          '(user_id, product_id), jadi produk yang sama tidak bisa masuk dua kali.',
        security,
        responses: {
          201: {
            description: 'Produk ditambahkan ke favorit',
            content: {
              'application/json': {
                example: { success: true, message: 'Produk ditambahkan ke favorit' }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Produk tidak ditemukan', 'Produk tidak ditemukan'),
          409: errorResponse('Produk sudah ada di favorit', 'Produk sudah ada di favorit'),
          500: serverError
        }
      },
      delete: {
        tags: ['Favorit'],
        summary: 'Hapus produk dari favorit (customer)',
        security,
        responses: {
          200: {
            description: 'Produk dihapus dari favorit',
            content: {
              'application/json': {
                example: { success: true, message: 'Produk dihapus dari favorit' }
              }
            }
          },
          401: unauthorized,
          403: forbidden,
          404: errorResponse('Produk tidak ada di favorit', 'Produk tidak ada di favorit'),
          500: serverError
        }
      }
    }
  }
};
