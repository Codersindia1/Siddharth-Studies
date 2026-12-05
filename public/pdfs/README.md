# Live PDFs & Google Drive Links for Netlify / Vercel Deployment

Any entry listed in `public/pdfs/manifest.json` appears live to all visitors when deployed on Netlify or Vercel—no backend or database required.

## Option A: Using Google Drive Links (No PDF files needed in GitHub)
1. Upload your PDF to Google Drive, click **Share**, and set General Access to **Anyone with the link (Viewer)**.
2. Copy the link, add it in the website's **Admin Dashboard** to preview it, and click **Copy JSON**.
3. Open `public/pdfs/manifest.json` in GitHub and paste the entry inside `[ ... ]`:

```json
[
  {
    "id": "nt-class-10-maths-sqp-2026",
    "title": "NEXT TOPPERS CLASS 10 MATHS SQP",
    "description": "CBSE Class 10 Mathematics Standard Sample Question Paper.",
    "classLevel": "10",
    "subject": "Mathematics",
    "category": "Next Toppers Papers",
    "subCategory": "Next Toppers Class 10 Sample Papers",
    "year": "2026",
    "tags": ["Next Toppers", "Class 10", "Maths", "SQP"],
    "featured": true,
    "driveLink": "https://drive.google.com/file/d/YOUR_DRIVE_FILE_ID/view?usp=sharing"
  }
]
```

## Option B: Using PDF Files Hosted in GitHub
Put `.pdf` files in `public/pdfs/` and use `"fileName": "your-file.pdf"` instead of `"driveLink"`.
