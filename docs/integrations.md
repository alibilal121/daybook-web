# Integrations & Security

> Complete reference for third-party services and account security in Daybook.

## Overview

Five integrations cover the security and identity layer:

| Integration | Purpose | Provider | Credentials needed |
|---|---|---|---|
| **2FA (TOTP)** | Extra login security | None (speakeasy) | No |
| **Email** | Transactional mail | SMTP (cPanel/Webmail) | Yes — SMTP password |
| **reCAPTCHA v3** | Bot protection on register + login | Google | Yes — site + secret keys |
| **Google Sign-In** | OAuth login | Google Cloud | Yes — client ID + secret |
| **Apple Sign-In** | OAuth login | Apple Developer | Yes — service/team/key IDs + .p8 |
| **SMS** | Phone verify + SMS 2FA | Twilio | Yes — SID + auth token |

Each integration has an admin panel page under **Third-party** in the sidebar. All credentials are stored 
in the database and can be updated without redeploying.

---

## 1. Two-Factor Authentication (TOTP)

### Database

```sql
CREATE TABLE user_2fa (
  user_id INT PRIMARY KEY,
  secret VARCHAR(64) NOT NULL,
  enabled TINYINT(1) DEFAULT 0,
  backup_codes LONGTEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_used TIMESTAMP NULL
);

