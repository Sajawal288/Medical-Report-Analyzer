const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');

const Report = require('../models/Report');
const analyzeMedicalReport = require('../utils/groq');
const { uploadBufferToCloudinary } = require('../utils/cloudinary');
const { ocrBuffer } = require('../utils/ocr');

const router = express.Router();

/* =========================
   MULTER STORAGE
   Vercel's filesystem is read-only/ephemeral, so files can't be saved
   to disk (uploads/) the way they were locally. We keep the file in
   memory instead, run pdf-parse on the buffer directly, and stream
   the original file to Cloudinary for permanent storage/download.
========================= */

const upload = multer({ storage: multer.memoryStorage() });

/* =========================
   UPLOAD REPORT
========================= */

router.post(
  '/upload',
  upload.single('report'),
  async (req, res) => {

    try {

      let extractedText = '';
      let analysis = 'Analysis pending';

      if (
        req.file &&
        req.file.mimetype === 'application/pdf'
      ) {

        try {

          const pdfData =
            await pdfParse(
              req.file.buffer
            );

          extractedText =
            pdfData.text;

        } catch (pdfError) {

          // Some PDFs (corrupted, malformed cross-reference table,
          // scanned-image-only PDFs, unusual generators) can't be
          // parsed by pdf-parse. Don't give up yet — fall through to
          // OCR below, which handles scanned/image-only PDFs fine.
          console.error(
            'PDF Parse Error:',
            pdfError.message
          );

        }

      } else if (
        req.file &&
        (
          req.file.mimetype === 'image/jpeg' ||
          req.file.mimetype === 'image/png'
        )
      ) {

        // JPG/PNG uploads have no text layer at all — they always
        // need OCR, there's no pdf-parse step to try first.
        extractedText = '';

      }

      // If we still don't have usable text (pdf-parse failed/returned
      // nothing, e.g. a scanned PDF, or this is a JPG/PNG image),
      // fall back to OCR before giving up on analysis entirely.
      if (
        req.file &&
        (!extractedText || extractedText.trim().length <= 20)
      ) {

        try {

          extractedText =
            await ocrBuffer(
              req.file.buffer,
              req.file.originalname,
              req.file.mimetype
            );

        } catch (ocrError) {

          console.error(
            'OCR Error:',
            ocrError.message
          );

          analysis =
            'Could not read text from this file (the file may be corrupted, blank, or in an unsupported format).';

        }

      }

      if (
        extractedText &&
        extractedText.trim().length > 20
      ) {

        try {

          analysis =
            await analyzeMedicalReport(
              extractedText
            );

        } catch (aiError) {

          console.error(
            'Groq Error:',
            aiError.message
          );

          analysis =
            'AI analysis unavailable';

        }

      }

      const uploadResult =
        await uploadBufferToCloudinary(
          req.file.buffer,
          'reports',
          'raw'
        );

      const report =
        await Report.create({

          userEmail:
            req.body.userEmail,

          fileName:
            req.file.originalname,

          filePath:
            uploadResult.secure_url,

          extractedText,

          analysis

        });

      res.status(201).json({

        success: true,

        report

      });

    } catch (error) {

      res.status(500).json({

        success: false,

        message: error.message

      });

    }

  }
);

/* =========================
   HISTORY
========================= */

router.get(
  '/history',
  async (req, res) => {

    try {

      const reports =
        await Report.find({

          userEmail:
            req.query.email

        }).sort({

          createdAt: -1

        });

      res.json(reports);

    } catch (error) {

      res.status(500).json({

        message:
          error.message

      });

    }

  }
);

/* =========================
   LATEST ANALYSIS
========================= */

router.get(
  '/latest-analysis',
  async (req, res) => {

    try {

      const report =
        await Report.findOne({

          userEmail:
            req.query.email

        }).sort({

          createdAt: -1

        });

      if (!report) {

        return res.status(404).json({

          message:
            'No reports found'

        });

      }

      res.json(report);

    } catch (error) {

      res.status(500).json({

        message:
          error.message

      });

    }

  }
);

/* =========================
   DASHBOARD STATS
========================= */

router.get(
  '/stats',
  async (req, res) => {

    try {

      const email =
        req.query.email;

      const totalReports =
        await Report.countDocuments({

          userEmail:
            email

        });

      const analyzedReports =
        await Report.countDocuments({

          userEmail:
            email,

          analysis: {

            $ne:
              'Analysis pending'

          }

        });

      const pendingReports =
        await Report.countDocuments({

          userEmail:
            email,

          analysis:
            'Analysis pending'

        });

      res.json({

        totalReports,

        analyzedReports,

        pendingReports

      });

    } catch (error) {

      res.status(500).json({

        message:
          error.message

      });

    }

  }
);

/* =========================
   SINGLE REPORT
========================= */

router.get(
  '/:id',
  async (req, res) => {

    try {

      const report =
        await Report.findOne({

          _id:
            req.params.id,

          userEmail:
            req.query.email

        });

      if (!report) {

        return res.status(404).json({

          message:
            'Report not found'

        });

      }

      res.json(report);

    } catch (error) {

      res.status(500).json({

        message:
          error.message

      });

    }

  }
);
/* =========================
   DOWNLOAD REPORT
========================= */

router.get(
  '/download/:id',
  async (req, res) => {

    try {

      const report = await Report.findById(
        req.params.id
      )

      if (!report) {

        return res.status(404).json({
          message: 'Report not found'
        })

      }

      // filePath is now a Cloudinary URL (not a local disk path),
      // so we redirect the browser straight to it to download/view.
      res.redirect(report.filePath)

    } catch (error) {

      console.error(error)

      res.status(500).json({
        message: error.message
      })

    }

  }
)

module.exports = router;