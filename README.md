# 🎙️ Sermon-to-eBook App

Convert church sermons and audio messages into professional, study-ready eBooks with AI.

## ✨ Features

- 🎵 Upload sermon audio files (MP3, WAV, M4A)
- 📝 Automatic transcription via AI
- 📚 Generate 3 different eBook concepts from one sermon
- 📖 Complete eBooks with chapters, key points, discussion questions, scripture references
- 🔐 Secure authentication (login/signup/logout)
- 💾 Download eBooks in .docx format
- 🆓 100% FREE to run (uses free tier APIs)

## 🛠️ Tech Stack

- **Frontend:** Next.js 14, React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend:** Next.js API Routes
- **Database:** MySQL (via phpMyAdmin)
- **Auth:** NextAuth.js
- **AI:** OpenRouter API (Llama 3.3 70B, Gemini 1.5 Flash)
- **Document Generation:** docx library
- **File Storage:** Local filesystem

## 📋 Prerequisites

Before you begin, ensure you have:

- Node.js 18+ installed
- MySQL installed (with phpMyAdmin)
- OpenRouter API key (free at https://openrouter.ai)
- Bible API key (free at https://scripture.api.bible)

## 🚀 Installation

### Step 1: Install Node.js Dependencies

```bash
npm install
```

### Step 2: Set Up MySQL Database

1. Open phpMyAdmin
2. Create a new database named `sermon_ebook`
3. Create a user with all privileges on this database

### Step 3: Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` with your details:

```env
# Database (MySQL)
DATABASE_URL="mysql://username:password@localhost:3306/sermon_ebook"

# NextAuth
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"
NEXTAUTH_URL="http://localhost:3000"

# OpenRouter API (FREE)
OPENROUTER_API_KEY="your_openrouter_key_here"

# Bible API (FREE)
BIBLE_API_KEY="your_bible_api_key_here"

# App Settings
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

**Generate NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

### Step 4: Set Up Database Schema

```bash
# Push schema to MySQL
npx prisma db push

# Generate Prisma Client
npx prisma generate
```

### Step 5: Create Upload Directories

```bash
mkdir -p public/uploads/audio
mkdir -p public/uploads/outputs
```

### Step 6: Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📖 Usage

1. **Sign Up:** Create an account at `/auth/signup`
2. **Sign In:** Login at `/auth/signin`
3. **Upload Sermon:** Go to `/upload` and drag/drop audio file
4. **Wait for Processing:** AI transcribes and analyzes (5-15 minutes)
5. **Choose eBook Concept:** Select from 3 AI-generated options
6. **Generate eBooks:** Click to create selected eBooks
7. **Download:** Get .docx files and transcription

## 🔑 Getting API Keys

### OpenRouter API (FREE)
1. Go to https://openrouter.ai
2. Sign up for free account
3. Go to "Keys" section
4. Create new API key
5. Copy to `.env` as `OPENROUTER_API_KEY`

### Bible API (FREE)
1. Go to https://scripture.api.bible
2. Sign up for free account
3. Create new application
4. Copy API key to `.env` as `BIBLE_API_KEY`

## 📁 Project Structure

```
sermon-to-ebook/
├── app/                    # Next.js app directory
│   ├── api/               # Backend API routes
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # User dashboard
│   ├── upload/            # Upload page
│   ├── processing/        # Processing status
│   ├── concepts/          # Concept selection
│   └── download/          # Download page
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   └── ...               # Custom components
├── lib/                   # Utility functions
├── prisma/                # Database schema
└── public/                # Static files
    └── uploads/          # User uploads
```

## 🐛 Troubleshooting

### Database Connection Error
- Verify MySQL is running
- Check DATABASE_URL in `.env`
- Ensure database `sermon_ebook` exists

### API Errors
- Verify OpenRouter API key is valid
- Check free tier limits not exceeded
- Ensure Bible API key is correct

### Upload Fails
- Check upload directories exist (`public/uploads/audio`)
- Verify file permissions
- Check file size (max 500MB)

## 💰 Cost Breakdown

**Monthly Cost: $0** (using free tiers)

- Next.js: FREE (open source)
- MySQL: FREE (local)
- NextAuth: FREE (open source)
- OpenRouter: FREE tier (Llama 3.3 70B, Gemini 1.5 Flash)
- Bible API: FREE tier (5000 requests/day)
- File Storage: FREE (local filesystem)

**Daily Processing Capacity:** 100-200 sermons/day (free tier)

## 🔒 Security

- Passwords hashed with bcrypt
- JWT session tokens
- SQL injection protection via Prisma
- CSRF protection built-in
- File upload validation

## 📝 License

MIT License - Free to use and modify

## 🤝 Support

For issues or questions, please open a GitHub issue.

## 🚀 Deployment

### Deploy to VPS (Recommended)

1. Get VPS ($5/month - DigitalOcean, Linode, Hetzner)
2. Install Node.js, MySQL, PM2
3. Clone repository
4. Run setup steps above
5. Use PM2 to keep app running:
   ```bash
   pm2 start npm --name "sermon-app" -- start
   ```

### Deploy to Vercel (Frontend only)

1. Push to GitHub
2. Import to Vercel
3. Set environment variables
4. Deploy

**Note:** For production, use external MySQL database (not local)

## ✅ What's Next?

- [ ] Test with real sermon
- [ ] Customize branding/colors
- [ ] Add email notifications
- [ ] Set up production database
- [ ] Configure domain
- [ ] Launch! 🎉
