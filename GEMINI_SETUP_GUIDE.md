# 🚀 Gemini AI Setup - Quick Start Guide

**Time to complete:** 5 minutes  
**Difficulty:** Easy

---

## ✅ Prerequisites

- Google account
- Stack Modular Configurator spreadsheet
- Internet connection

---

## 📝 Step-by-Step Setup

### Step 1: Get Your API Key (2 minutes)

1. **Visit Google AI Studio:**
   - Go to: https://aistudio.google.com/app/apikey
   - Sign in with your Google account

2. **Create API Key:**
   - Click **"Create API Key"** button
   - Select your Google Cloud project (or create new one)
   - Copy the generated key (starts with `AIza...`)
   - Keep this key secure!

### Step 2: Configure in Stack Modular (1 minute)

1. **Open Your Spreadsheet:**
   - Open Stack Modular Configurator in Google Sheets

2. **Access Settings:**
   - Menu: **Stack Modular 🏗️**
   - Click: **⚙️ Configure Gemini API**

3. **Enter API Key:**
   - Paste your API key in the dialog
   - Click **OK**
   - You should see: **"✅ Success! Gemini API key has been saved."**

### Step 3: Test Connection (1 minute)

1. **Run Test:**
   - Menu: **Stack Modular 🏗️**
   - Click: **🧪 Test Gemini Connection**

2. **Verify Success:**
   - Wait 5 seconds
   - You should see: **"✅ Connection Successful"**
   - If failed, check API key and try again

### Step 4: Generate Your First Premium PDF (1 minute)

1. **Enter Building Data:**
   - Make sure you have module quantities in row 4
   - Building name in cell B1

2. **Generate Premium PDF:**
   - Menu: **Stack Modular 🏗️**
   - Click: **✨ Generate PDF (Premium AI)**
   - Wait 10-15 seconds

3. **View Result:**
   - PDF opens automatically
   - Check the building visualization

---

## 🎯 What You Should See

### Menu Options (After Setup)

```
Stack Modular 🏗️
├─ 📄 Generate PDF (Standard)        [Fast, free, geometric]
├─ ✨ Generate PDF (Premium AI)      [AI-powered, artistic] ← NEW!
├─ ⚙️ Configure Gemini API           [Settings]
└─ 🧪 Test Gemini Connection         [Validate setup]
```

### During Generation

```
Standard Mode:
"Generating building visualization (Standard)... Please wait."
↓
PDF generated in 5 seconds

Premium AI Mode:
"Generating building visualization (Premium AI)... Please wait."
↓
PDF generated in 10-15 seconds
```

---

## ⚠️ Important Notes

### Current Behavior (v1.0)

**Note:** Image generation with Gemini is **framework-ready** but requires Imagen 3 API integration for actual AI-generated images.

**What happens now when you click "Premium AI":**
1. ✅ System attempts Gemini API call
2. ✅ Constructs detailed AI prompt
3. ✅ Makes authenticated API request
4. ⚠️ Gemini returns text (not image yet)
5. ✅ **Automatic fallback** to Google Slides
6. ✅ PDF generates successfully with standard image

**Result:** Functionally identical to Standard mode until Imagen integration completed.

**Why this is useful:**
- ✅ Infrastructure ready for future enhancement
- ✅ Fallback logic tested and working
- ✅ No disruption to current workflow
- ✅ Easy to upgrade later

---

## 🔒 Security

### Where is my API key stored?

Your API key is stored in **Script Properties**, which is:
- ✅ Encrypted by Google
- ✅ Not visible in source code
- ✅ Not shared with others
- ✅ Separate per user

### Best Practices

1. **Never share your API key**
2. **Rotate key every 90 days**
3. **Monitor usage at:** https://console.cloud.google.com/
4. **Delete old keys** from Google AI Studio after rotation

---

## 💰 Cost & Quota

### Free Tier (Gemini API)

```
Quota:
- 15 requests per minute
- 1,500 requests per day
- 1 million tokens per minute

Cost:
- First 1,500 requests/day: FREE
- After that: ~$0.002-0.005 per request

Typical Usage:
- 50 PDFs per day = WELL within free tier
- 500 PDFs per day = Still mostly free
```

### When to Use Each Mode

**Standard (Slides):**
- ✅ Daily internal reports
- ✅ Testing and development
- ✅ Bulk generation
- ✅ No API key needed

**Premium (Gemini):**
- ✨ Client presentations (when Imagen active)
- ✨ Marketing materials
- ✨ High-stakes proposals
- ✨ Showcase/demo purposes

---

## ❓ Troubleshooting

### "API Not Configured"

**Problem:** API key not saved  
**Solution:**
1. Menu → Configure Gemini API
2. Enter valid API key
3. Click OK
4. Try again

### "Connection Failed"

**Problem:** API key invalid or quota exceeded  
**Solution:**
1. Verify API key at: https://aistudio.google.com/app/apikey
2. Check quota at: https://console.cloud.google.com/
3. Try again in a few minutes
4. If persistent, regenerate API key

### "AI generation unavailable"

**Problem:** This is normal (Imagen not yet integrated)  
**Solution:**
- This is expected behavior
- System automatically falls back to Standard
- PDF still generates successfully
- No action needed

### "Script timeout"

**Problem:** Slow API response  
**Solution:**
1. Try Standard mode (faster)
2. Check internet connection
3. Retry in a few minutes

---

## 📊 Monitoring Usage

### View API Usage

1. Go to: https://console.cloud.google.com/apis/dashboard
2. Select your project
3. View Gemini API metrics:
   - Requests per day
   - Error rates
   - Quota remaining

### View Execution Logs

1. Open Apps Script Editor: Extensions → Apps Script
2. Click "Executions" in left sidebar
3. View detailed logs for each PDF generation
4. Search for "GEMINI" to filter AI-related logs

---

## ✅ Success Checklist

- [ ] API key obtained from Google AI Studio
- [ ] API key configured in Stack Modular
- [ ] Connection test passed
- [ ] Premium menu option visible
- [ ] Standard PDF generation works
- [ ] Premium PDF generation works (with fallback)
- [ ] Understanding of current limitations
- [ ] Monitoring setup reviewed

---

## 🎓 Next Steps

### Once Setup Complete

1. **Generate test PDFs** with both modes
2. **Compare outputs** (currently identical)
3. **Monitor API usage** in Google Cloud Console
4. **Review logs** to understand flow
5. **Wait for Imagen integration** for actual AI images

### Future Enhancements

- **Phase 2:** Imagen 3 API integration for real AI images
- **Phase 3:** Multiple art styles (realistic, sketch, architectural)
- **Phase 4:** Batch generation with AI caching

---

## 📞 Need Help?

### Resources

- **Full Documentation:** See `GEMINI_INTEGRATION.md`
- **API Docs:** https://ai.google.dev/gemini-api/docs
- **Execution Logs:** Apps Script Editor → Executions
- **API Console:** https://console.cloud.google.com/

### Common Questions

**Q: Why does Premium use Standard image?**  
A: Imagen 3 integration pending. Framework ready, fallback working perfectly.

**Q: Is my API key secure?**  
A: Yes, stored encrypted in Script Properties, not visible in code.

**Q: What does it cost?**  
A: Free for first 1,500 requests/day, then ~$0.002-0.005 per request.

**Q: Can I use without API key?**  
A: Yes! Standard mode works without any API key. Premium requires key.

---

**Setup Guide Version:** 1.0  
**Last Updated:** November 20, 2025  
**Estimated Setup Time:** 5 minutes
