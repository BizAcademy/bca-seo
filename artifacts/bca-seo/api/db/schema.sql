-- =====================================================================
-- BCA SEO - Schéma MariaDB (10.6 ou plus récent)
-- Appliqué automatiquement par : npm run db:migrate
-- La collation utf8mb4_unicode_ci rend la recherche insensible
-- aux accents et aux majuscules (« electricien » trouve « Électricien »).
-- =====================================================================

CREATE TABLE IF NOT EXISTS users (
  id            CHAR(36)     NOT NULL,
  email         VARCHAR(190) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  full_name     VARCHAR(80)  NOT NULL,
  whatsapp      VARCHAR(20)  NULL,
  country       VARCHAR(60)  NULL,
  city          VARCHAR(60)  NULL,
  role          ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  is_banned     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Photo de profil, affichée sur la carte des annonces professionnelles.
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_path VARCHAR(255) NULL AFTER city;

CREATE TABLE IF NOT EXISTS listings (
  id               CHAR(36)      NOT NULL,
  owner_id         CHAR(36)      NOT NULL,
  kind             ENUM('professionnel', 'logement', 'hotel', 'restaurant', 'piscine', 'ecole', 'autre') NOT NULL,
  title            VARCHAR(100)  NOT NULL,
  description      TEXT          NOT NULL,

  -- Profil professionnel
  profession       VARCHAR(80)   NULL,
  experience_years SMALLINT      NULL,
  education_level  VARCHAR(80)   NULL,
  cv_path          VARCHAR(255)  NULL,
  portfolio_url    VARCHAR(300)  NULL,

  -- Localisation
  country          VARCHAR(60)   NOT NULL,
  city             VARCHAR(60)   NOT NULL,
  district         VARCHAR(80)   NULL,

  -- Contact et prix indicatif
  whatsapp         VARCHAR(20)   NOT NULL,
  price            DECIMAL(14,2) NULL,
  price_unit       VARCHAR(30)   NULL,

  -- Modération
  status           ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  reject_reason    VARCHAR(300)  NULL,

  created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_listings_status_created (status, created_at),
  KEY idx_listings_owner (owner_id),
  CONSTRAINT fk_listings_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS listing_media (
  id          CHAR(36)              NOT NULL,
  listing_id  CHAR(36)              NOT NULL,
  type        ENUM('image', 'video') NOT NULL,
  path        VARCHAR(255)          NOT NULL,
  position    SMALLINT              NOT NULL DEFAULT 0,
  created_at  DATETIME              NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_media_listing (listing_id, position),
  CONSTRAINT fk_media_listing FOREIGN KEY (listing_id) REFERENCES listings (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Images des pages d'accueil, choisies dans le panneau d'administration.
-- Sans ligne pour une page, l'application affiche son illustration intégrée.
CREATE TABLE IF NOT EXISTS welcome_images (
  slide       VARCHAR(20)  NOT NULL,
  path        VARCHAR(255) NOT NULL,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (slide)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
