# 🎯 QUICK START - Next Session Priorities

**Read this first, then see SESSION_HANDOFF.md for full details**

---

## ✅ COMPLETED (Don't Re-do These)

- [x] Fixed blank first page issue (heading removal works!)
- [x] Redesigned building to vertical stack (looks amazing!)
- [x] Increased module size (80×45pt, much better)
- [x] Modern color palette implemented
- [x] Image size increased to 480pt
- [x] Comprehensive logging added

---

## 🔴 TOP PRIORITY: PDF Layout Refinement

### The Current Issue
The PDF generates successfully on 1 page, but the layout needs refinement:
- Building image could be **larger and more prominent**
- Spacing between sections could be **optimized**
- Overall visual hierarchy needs **fine-tuning**

### Quick Wins (Do These First)

#### 1️⃣ Increase Image Size (2 minutes)
**File:** `DocBuilder.gs` line 12  
**Change:** `IMAGE_MAX_WIDTH = 480` → `IMAGE_MAX_WIDTH = 580`  
**Deploy:** `clasp push`  
**Test:** Generate PDF, check if image is more impactful

#### 2️⃣ Adjust Spacing (5 minutes)
**File:** `Config.gs` lines 45-48  
**Try these values:**
```javascript
const SPACING_TABLE_AFTER = 18;   // Was 12
const SPACING_IMAGE_BEFORE = 15;  // Was 12
const SPACING_IMAGE_AFTER = 15;   // Was 12
```
**Deploy & Test**

#### 3️⃣ Remove "Module Breakdown" Heading (10 minutes)
**File:** `Cleanup.gs` - `removeBuildingSummaryHeading_()` function  
**Add this pattern to removal logic:**
```javascript
if (text.match(/Module Breakdown/i)) {
  shouldRemove = true;
  reason = 'CONTAINS_MODULE_BREAKDOWN';
}
```
**Deploy & Test**

---

## 📋 Testing Checklist

After each change:
1. Run `clasp push`
2. Open Google Sheet
3. Menu → Stack Modular → Generate PDF
4. Check PDF visually:
   - [ ] Image is large and prominent
   - [ ] Spacing feels balanced
   - [ ] No unwanted headings
   - [ ] Overall looks professional
   - [ ] Fits on single page

---

## 🔍 Where Things Are

### Key Files
- `Config.gs` - Spacing constants (lines 30-55)
- `DocBuilder.gs` - Image size (line 12), PDF generation (lines 27-100)
- `SlidesBuilder.gs` - Building visualization (lines 40-150)
- `Cleanup.gs` - Heading removal (lines 20-130)
- `DocFormatter.gs` - Spacing optimization (lines 200-324)

### Key Functions
- `createPdfFromTemplate_()` - Main PDF orchestration
- `removeBuildingSummaryHeading_()` - Removes unwanted headings
- `createBuildingImageBlob_()` - Generates vertical stack
- `insertBuildingImage_()` - Places image in document

---

## 🚫 DO NOT TOUCH (Working Code)

- Heading removal logic (already works!)
- Vertical stacking algorithm (perfect as-is!)
- Function call order (timing is critical!)
- Color palette (modern & professional!)

---

## 💡 If You Get Stuck

1. **Check logs:** Apps Script Editor → Executions
2. **Review handoff doc:** `SESSION_HANDOFF.md` (comprehensive details)
3. **Test incrementally:** One change at a time, deploy & test
4. **Template inspection:** Open template doc manually to check structure

---

## 🎯 Success Criteria

The PDF layout is "done" when:
- ✅ Building image is large and commanding
- ✅ Spacing between sections feels balanced
- ✅ No unwanted headings or extra space
- ✅ Everything fits on single page
- ✅ Overall impression is "WOW, professional!"

---

**Start with Quick Win #1 (increase image size) and test. Then iterate!**

Good luck! 🚀
