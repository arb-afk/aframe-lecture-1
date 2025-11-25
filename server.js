// server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

// Function to get all HTML files in the directory
function getHtmlFiles(callback) {
  fs.readdir(__dirname, (err, files) => {
    if (err) {
      callback([]);
      return;
    }
    const htmlFiles = files.filter(file => file.endsWith('.html'));
    callback(htmlFiles);
  });
}

// Function to generate index page HTML
function generateIndexPage(htmlFiles) {
  const links = htmlFiles.map(file => 
    `        <li><a href="/${file}">${file}</a></li>`
  ).join('\n');
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>A-Frame Lecture Files</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 50px auto;
            padding: 20px;
            background: #f5f5f5;
        }
        h1 {
            color: #333;
        }
        ul {
            list-style: none;
            padding: 0;
        }
        li {
            margin: 10px 0;
            background: white;
            padding: 15px;
            border-radius: 5px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        a {
            text-decoration: none;
            color: #0066cc;
            font-size: 18px;
        }
        a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <h1>A-Frame Lecture Files</h1>
    <ul>
${links}
    </ul>
</body>
</html>`;
}

http.createServer((req, res) => {
  console.log(`Request for ${req.url}`);

  // Handle root path - generate index page
  if (req.url === '/' || req.url === '/index.html') {
    getHtmlFiles((htmlFiles) => {
      const indexHtml = generateIndexPage(htmlFiles);
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(indexHtml, 'utf-8');
    });
    return;
  }

  // Remove query string and hash
  let filePath = req.url.split('?')[0].split('#')[0];
  
  // Remove leading slash
  if (filePath.startsWith('/')) {
    filePath = filePath.substring(1);
  }
  
  // Security: prevent directory traversal
  if (filePath.includes('..') || filePath.includes('\\')) {
    res.writeHead(403);
    res.end('Forbidden: Invalid path');
    return;
  }
  
  // Normalize path for Windows
  filePath = path.normalize(path.join(__dirname, filePath));

  // Security: ensure the resolved path is still within the project directory
  const resolvedPath = path.resolve(filePath);
  const projectDir = path.resolve(__dirname);
  if (!resolvedPath.startsWith(projectDir)) {
    res.writeHead(403);
    res.end('Forbidden: Path outside project directory');
    return;
  }

  const extname = path.extname(filePath);
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.gltf': 'model/gltf+json',
    '.glb': 'model/gltf-binary',
    '.obj': 'text/plain',
    '.exr': 'image/x-exr',
  };

  const contentType = mimeTypes[extname] || 'application/octet-stream';

  fs.readFile(filePath, (error, content) => {
    if (error) {
      console.log(`Error reading file: ${filePath} - ${error.message}`);
      res.writeHead(404, { 'Content-Type': 'text/html' });
      res.end(`<html><body><h1>404 - File Not Found</h1><p>Could not find: ${req.url}</p><p><a href="/">Back to index</a></p></body></html>`);
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
}).listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  getHtmlFiles((htmlFiles) => {
    if (htmlFiles.length > 0) {
      console.log(`Available HTML files:`);
      htmlFiles.forEach(file => {
        console.log(`  - http://localhost:${PORT}/${file}`);
      });
    } else {
      console.log(`No HTML files found in directory`);
    }
  });
});
