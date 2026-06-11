// routes/notebooks/images.js — equivalent of 002_images.ipynb
// Fire risk assessment from satellite images using Claude Vision
import express from 'express';
import multer from 'multer';
import claude from '../../core/claude.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

const FIRE_RISK_PROMPT = `Analyze the attached satellite image of a property with these specific steps:

1. Residence identification: Locate the primary residence on the property by looking for:
   - The largest roofed structure
   - Typical residential features (driveway connection, regular geometry)
   - Distinction from other structures (garages, sheds, pools)
   Describe the residence's location relative to property boundaries and other features.

2. Tree overhang analysis: Examine all trees near the primary residence:
   - Identify any trees whose canopy extends directly over any portion of the roof
   - Estimate the percentage of roof covered by overhanging branches (0-25%, 25-50%, 50-75%, 75-100%)
   - Note particularly dense areas of overhang

3. Fire risk assessment: For any overhanging trees, evaluate:
   - Potential wildfire vulnerability (ember catch points, continuous fuel paths to structure)
   - Proximity to chimneys, vents, or other roof openings if visible
   - Areas where branches create a "bridge" between wildland vegetation and the structure

4. Defensible space identification: Assess the property's overall vegetative structure:
   - Identify if trees connect to form a continuous canopy over or near the home
   - Note any obvious fuel ladders (vegetation that can carry fire from ground to tree to roof)

5. Fire risk rating: Based on your analysis, assign a Fire Risk Rating from 1-4:
   - Rating 1 (Low Risk): No tree branches overhanging the roof, good defensible space
   - Rating 2 (Moderate Risk): Minimal overhang (<25% of roof), some separation between canopies
   - Rating 3 (High Risk): Significant overhang (25-50% of roof), connected canopies
   - Rating 4 (Severe Risk): Extensive overhang (>50% of roof), dense vegetation against structure

For each item (1-5), write one sentence summarizing your findings. End with the numeric Fire Risk Rating (1-4) and brief justification.`;

// POST /api/images/analyze — upload image file for fire risk assessment
router.post('/analyze', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image file uploaded' });

    const base64Image = req.file.buffer.toString('base64');
    const mediaType = req.file.mimetype || 'image/jpeg';

    const messages = [];
    claude.addUserMessage(messages, [
      {
        type: 'image',
        source: { type: 'base64', media_type: mediaType, data: base64Image },
      },
      { type: 'text', text: FIRE_RISK_PROMPT },
    ]);

    const response = await claude.chat({ messages, maxTokens: 1500 });
    res.json({ analysis: claude.textFromMessage(response) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/images/analyze-url — analyze image from URL
router.post('/analyze-url', async (req, res) => {
  try {
    const { imageUrl, prompt = FIRE_RISK_PROMPT } = req.body;
    if (!imageUrl) return res.status(400).json({ error: 'imageUrl is required' });

    const messages = [];
    claude.addUserMessage(messages, [
      { type: 'image', source: { type: 'url', url: imageUrl } },
      { type: 'text', text: prompt },
    ]);

    const response = await claude.chat({ messages, maxTokens: 1500 });
    res.json({ analysis: claude.textFromMessage(response) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
