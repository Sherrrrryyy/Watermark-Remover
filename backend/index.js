import express from 'express';
import multer from 'multer';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const upload = multer({ dest: 'uploads/' });
const PORT = 4000;

// Enable CORS for all origins or specify your frontend URL
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));

// Helper function to find Python executable
function findPythonCommand() {
  const commands = ['python', 'python3', 'py'];
  return new Promise((resolve) => {
    let checked = 0;
    commands.forEach(cmd => {
      const test = spawn(cmd, ['--version']);
      test.on('close', (code) => {
        if (code === 0) {
          resolve(cmd);
        } else {
          checked++;
          if (checked === commands.length) {
            resolve('python'); // Default fallback
          }
        }
      });
      test.on('error', () => {
        checked++;
        if (checked === commands.length) {
          resolve('python');
        }
      });
    });
  });
}

app.post('/api/remove', upload.single('image'), async (req, res) => {
  if(!req.file) return res.status(400).send('No file');
  
  const inPath = path.resolve(req.file.path);
  const outPath = inPath + '_out.png';

  try {
    // Find Python command
    const pythonCmd = await findPythonCommand();
    console.log(`Using Python command: ${pythonCmd}`);

    // Check if Python script exists
    const scriptPath = path.join(__dirname, 'remove_watermark.py');
    if (!fs.existsSync(scriptPath)) {
      return res.status(500).send('Python script not found');
    }

    // Call Python script
    const py = spawn(pythonCmd, [scriptPath, inPath, outPath]);

    let errorOutput = '';
    py.stdout.on('data', data => console.log('Python:', data.toString()));
    py.stderr.on('data', data => {
      errorOutput += data.toString();
      console.error('Python Error:', data.toString());
    });

    py.on('close', code => {
      // Cleanup uploaded file
      fs.unlink(inPath, () => {});
      
      if(code !== 0 || !fs.existsSync(outPath)){
        console.error('Python script failed with code:', code, 'Error:', errorOutput);
        return res.status(500).json({ 
          error: 'Processing failed', 
          details: errorOutput || 'Unknown error occurred' 
        });
      }
      
      res.sendFile(outPath, err => {
        // Cleanup output file
        fs.unlink(outPath, () => {});
        if(err) {
          console.error('Error sending file:', err);
          res.status(500).send('Error sending processed file');
        }
      });
    });

    py.on('error', (err) => {
      console.error('Failed to start Python:', err);
      fs.unlink(inPath, () => {});
      res.status(500).json({ 
        error: 'Python not found', 
        details: 'Please install Python and ensure it is in your PATH' 
      });
    });

  } catch (error) {
    console.error('Server error:', error);
    fs.unlink(inPath, () => {});
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend server is running' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log('  POST /api/remove - Remove watermark from image');
  console.log('  GET  /api/health - Health check');
});
