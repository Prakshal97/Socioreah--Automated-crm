import { Router, Request, Response } from 'express';
import { trackEmailOpen, sendEmailDirect } from '../../infrastructure/smtp/email.service';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();

// Send direct one-off email
router.post('/send', authenticate, async (req: Request, res: Response) => {
  try {
    const { to, subject, html, leadId, smtpConfigId } = req.body;
    if (!to || !subject || !html) {
      res.status(400).json({ success: false, message: 'to, subject, and html are required' });
      return;
    }

    await sendEmailDirect({
      to,
      subject,
      html,
      leadId,
      smtpConfigId
    });

    res.json({ success: true, message: 'Email sent successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error instanceof Error ? error.message : 'Failed to send email' });
  }
});

// Tracking pixel endpoint — no auth required (called by email clients)
router.get('/track/open/:trackingId', async (req: Request, res: Response) => {
  try {
    await trackEmailOpen(req.params.trackingId);
  } catch { /* ignore */ }

  // Return 1x1 transparent GIF
  const pixel = Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    'base64'
  );
  res.setHeader('Content-Type', 'image/gif');
  res.setHeader('Content-Length', pixel.length);
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.end(pixel);
});

export default router;
