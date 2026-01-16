// --- CONFIGURATION ---
const input = document.getElementById('markdown-input');
const preview = document.getElementById('preview');
const wordCount = document.getElementById('word-count');
const charCount = document.getElementById('char-count');

// Configure Marked with Highlight.js
marked.setOptions({
    highlight: function(code, lang) {
        const language = hljs.getLanguage(lang) ? lang : 'plaintext';
        return hljs.highlight(code, { language }).value;
    },
    breaks: true,
    gfm: true
});

// --- CORE FUNCTIONS ---

function updatePreview() {
    const rawValue = input.value;
    
    // 1. Parse Markdown
    const dirtyHTML = marked.parse(rawValue);
    
    // 2. Sanitize HTML (Enterprise Security)
    const cleanHTML = DOMPurify.sanitize(dirtyHTML);
    
    // 3. Render
    preview.innerHTML = cleanHTML;
    
    // 4. Update Stats
    updateStats(rawValue);
    
    // 5. Local Persistence
    localStorage.setItem('proWrite_content', rawValue);
}

// Debounce function to prevent lag during heavy typing
function debounce(fn, delay) {
    let timeout;
    return function() {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn.apply(this, arguments), delay);
    };
}

function updateStats(text) {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    wordCount.innerText = `Words: ${words}`;
    charCount.innerText = `Chars: ${text.length}`;
}

let currentDownloadFn = null; // Stores the active download function

/**
 * Open Modal with Preview
 * @param {string} format - The file format label
 * @param {HTMLElement|string} content - What to show in preview
 * @param {Function} downloadFn - The function to run if 'Download' is clicked
 */
function showExportModal(format, content, downloadFn) {
    const modal = document.getElementById('export-modal');
    const container = document.getElementById('export-preview-container');
    const info = document.getElementById('export-info');
    
    // Reset and Set Content
    container.innerHTML = '';
    if (typeof content === 'string') {
        container.innerText = content; // For raw MD/HTML
    } else {
        container.appendChild(content.cloneNode(true)); // For PDF/Image Preview
    }

    info.innerText = `Format: ${format.toUpperCase()}`;
    currentDownloadFn = downloadFn;
    
    modal.style.display = 'block';
}

// function showExportModal(format, content, downloadFn) {
//     const modal = document.getElementById('export-modal');
//     const container = document.getElementById('export-preview-container');
//     const info = document.getElementById('export-info');
    
//     // Clear styles that might interfere with A4 look
//     container.style.background = 'transparent';
//     container.style.boxShadow = 'none';
//     container.style.padding = '0';
    
//     container.innerHTML = '';
    
//     if (typeof content === 'string') {
//         const pre = document.createElement('pre');
//         pre.className = 'code-preview';
//         pre.innerText = content;
//         container.appendChild(pre);
//     } else {
//         container.appendChild(content.cloneNode(true));
//     }

//     info.innerText = `Format: ${format.toUpperCase()}`;
//     currentDownloadFn = downloadFn;
    
//     modal.style.display = 'block';
// }

function closeModal() {
    document.getElementById('export-modal').style.display = 'none';
    currentDownloadFn = null;
}

// Global Download Button click listener
document.getElementById('confirm-download-btn').onclick = () => {
    if (currentDownloadFn) {
        currentDownloadFn();
        closeModal();
    }
};

// --- REFACTORED EXPORT FUNCTIONS ---

async function exportPDF() {
    const element = document.getElementById('preview');
    
    // Show Preview Modal first
    showExportModal('PDF Document', element, () => {
        const opt = {
            margin: 10,
            filename: 'document.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        html2pdf().set(opt).from(element).save();
    });
}

async function exportImage() {
    const node = document.getElementById('preview');
    const backgroundColor = getComputedStyle(document.body).getPropertyValue('--bg-color');

    // Create a high-res data URL for the image preview
    const dataUrl = await htmlToImage.toPng(node, { backgroundColor });
    const img = new Image();
    img.src = dataUrl;
    img.style.width = "100%";

    showExportModal('PNG Image', img, () => {
        const link = document.createElement('a');
        link.download = 'export.png';
        link.href = dataUrl;
        link.click();
    });
}
function exportMarkdown() {
    const mdContent = document.getElementById('markdown-input').value;
    
    showExportModal('Markdown File', mdContent, () => {
        const blob = new Blob([mdContent], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'notes.md';
        a.click();
    });
}

function copyHTML() {
    const htmlContent = document.getElementById('preview').innerHTML;
    
    showExportModal('Raw HTML', htmlContent, () => {
        navigator.clipboard.writeText(htmlContent);
        alert('Copied to clipboard!');
    });
}

// --- EXPORT FEATURES ---

// async function exportPDF() {
//     const element = document.getElementById('preview');
//     const opt = {
//         margin: 10,
//         filename: 'document.pdf',
//         image: { type: 'jpeg', quality: 0.98 },
//         html2canvas: { scale: 2, useCORS: true },
//         jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
//     };
//     html2pdf().set(opt).from(element).save();
// }

// async function exportImage() {
//     const node = document.getElementById('preview');
//     // We add a temporary background to ensure it's not transparent
//     const style = { background: getComputedStyle(document.body).getPropertyValue('--bg-color') };
    
//     htmlToImage.toPng(node, { backgroundColor: style.background })
//         .then(dataUrl => {
//             const link = document.createElement('a');
//             link.download = 'pro-write-export.png';
//             link.href = dataUrl;
//             link.click();
//         });
// }

// function exportMarkdown() {
//     const blob = new Blob([input.value], { type: 'text/markdown' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = 'notes.md';
//     a.click();
// }

// function copyHTML() {
//     navigator.clipboard.writeText(preview.innerHTML);
//     alert('HTML copied to clipboard!');
// }

// --- UI ENHANCEMENTS ---

function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('proWrite_theme', isDark ? 'dark' : 'light');
}

// Sync Scroll: Scrolling the editor moves the preview
input.addEventListener('scroll', () => {
    const scrollPercentage = input.scrollTop / (input.scrollHeight - input.clientHeight);
    preview.scrollTop = scrollPercentage * (preview.scrollHeight - preview.clientHeight);
});

// Initial Load
window.addEventListener('DOMContentLoaded', () => {
    // Load Content
    const savedContent = localStorage.getItem('proWrite_content');
    if (savedContent) {
        input.value = savedContent;
        updatePreview();
    }
    
    // Load Theme
    if (localStorage.getItem('proWrite_theme') === 'dark') {
        document.body.classList.add('dark-theme');
    }
});

// Event Listener with Debounce (300ms)
input.addEventListener('input', debounce(updatePreview, 300));

/**
 * Core Insertion Logic
 * @param {string} type - The type of formatting to apply
 */
function insert(type) {
    const textarea = document.getElementById('markdown-input');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    const beforeText = textarea.value.substring(0, start);
    const afterText = textarea.value.substring(end);

    let insertion = {
        prefix: '',
        suffix: '',
        placeholder: 'text'
    };

    // Shortcut Definitions
    switch (type) {
        case 'h1': insertion.prefix = '# '; break;
        case 'h2': insertion.prefix = '## '; break;
        case 'h3': insertion.prefix = '### '; break;
        case 'bold': 
            insertion.prefix = '**'; 
            insertion.suffix = '**'; 
            break;
        case 'italic': 
            insertion.prefix = '_'; 
            insertion.suffix = '_'; 
            break;
        case 'strike': 
            insertion.prefix = '~~'; 
            insertion.suffix = '~~'; 
            break;
        case 'ul': insertion.prefix = '- '; break;
        case 'ol': insertion.prefix = '1. '; break;
        case 'check': insertion.prefix = '- [ ] '; break;
        case 'link':
            insertion.prefix = '[';
            insertion.suffix = '](https://example.com)';
            insertion.placeholder = 'link text';
            break;
        case 'code-block':
            insertion.prefix = '```javascript\n';
            insertion.suffix = '\n```';
            insertion.placeholder = '// code here';
            break;
        case 'table':
            insertion.prefix = '\n| Header | Header |\n| --- | --- |\n| Cell | Cell |\n';
            insertion.placeholder = '';
            break;
    }

    // Process the text
    const content = selectedText || insertion.placeholder;
    const newText = beforeText + insertion.prefix + content + insertion.suffix + afterText;
    
    // Update Textarea
    textarea.value = newText;
    
    // Set focus back and select the inserted text
    textarea.focus();
    const newCursorPos = start + insertion.prefix.length;
    textarea.setSelectionRange(
        newCursorPos, 
        newCursorPos + content.length
    );

    // Trigger preview update
    updatePreview();
}

// Key Binding Support (Enterprise standard: Ctrl+B, Ctrl+I, etc.)
document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey)) {
        switch (e.key.toLowerCase()) {
            case 'b': e.preventDefault(); insert('bold'); break;
            case 'i': e.preventDefault(); insert('italic'); break;
            case 'k': e.preventDefault(); insert('link'); break;
        }
    }
});

// Translate Swagger to MD
/**
 * Converts OpenAPI/Swagger JSON/YAML from a URL to enterprise-grade Markdown.
 * @param {string} url - URL of the OpenAPI/Swagger file (JSON or YAML).
 * @returns {Promise<string>} Generated Markdown content.
 */
async function convertOpenAPIToMarkdown(url) {
  try {
    // Fetch the OpenAPI file from the URL
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
    const rawContent = await response.text();

    // Determine if content is YAML or JSON and parse
    let spec;
    if (url.endsWith('.yaml') || url.endsWith('.yml')) {
      // Use js-yaml for YAML parsing (include this library in your project)
      const yaml = (await import('js-yaml')).default;
      spec = yaml.load(rawContent);
    } else {
      spec = JSON.parse(rawContent);
    }

    // Generate Markdown content
    let markdown = `# ${spec.info.title}\n`;
    markdown += `**Version:** ${spec.info.version}\n\n`;
    markdown += `**Description:** ${spec.info.description || 'No description provided.'}\n\n`;

    // Add TOC (Table of Contents)
    markdown += "## Table of Contents\n";
    markdown += "- [Overview](#overview)\n";
    markdown += "- [Endpoints](#endpoints)\n";
    markdown += "- [Components](#components)\n";
    markdown += "- [Security](#security)\n\n";

    // Overview Section
    markdown += "<a name=\"overview\"></a>\n";
    markdown += "## Overview\n";
    markdown += `**Servers:**\n`;
    spec.servers?.forEach(server => {
      markdown += `- ${server.url} ${server.description || ''}\n`;
    });
    markdown += `\n`;

    // Paths Section
    markdown += "<a name=\"endpoints\"></a>\n";
    markdown += "## Endpoints\n";
    for (const [path, methods] of Object.entries(spec.paths)) {
      markdown += `### ${path}\n`;
      for (const [method, details] of Object.entries(methods)) {
        markdown += `#### ${method.toUpperCase()} ${path}\n`;
        markdown += `- **Tags:** ${details.tags?.join(', ') || 'N/A'}\n`;
        markdown += `- **Summary:** ${details.summary || 'N/A'}\n`;
        markdown += `- **Description:** ${details.description || 'N/A'}\n`;

        // Parameters Table
        if (details.parameters?.length) {
          markdown += "| Parameter | In | Type | Required | Description |\n";
          markdown += "|-----------|----|------|----------|-------------|\n";
          details.parameters.forEach(param => {
            markdown += `| ${param.name} | ${param.in} | ${param.schema?.type || 'N/A'} | ${param.required ? 'Yes' : 'No'} | ${param.description || 'N/A'} |\n`;
          });
          markdown += "\n";
        }

        // Request Body
        if (details.requestBody) {
            markdown += "**Request Body:**\n";
            for (const [contentType, body] of Object.entries(details.requestBody.content)) {
                markdown += `- **${contentType}**\n`;
                // Simplify schema display (customize further for nested schemas)
                // markdown += `  ```json\n${JSON.stringify(body, null, 2)}\n```\n`;
                markdown += "  ```json\n";
                markdown += `${JSON.stringify(body, null, 2)}\n`;
                markdown += "  ```\n";
            }
        }

        // Responses
        if (details.responses) {
            markdown += "**Responses:**\n";
            for (const [status, response] of Object.entries(details.responses)) {
                markdown += `- **${status}**: ${response.description}\n`;
                if (response.content) {
                    markdown += "  ```json\n";
                    markdown += `${JSON.stringify(response.content, null, 2)}\n`;
                    markdown += "  ```\n";
                }
            }
        }

        markdown += "\n\n";
      }
    }

    // Components Section (Schemas, Security, etc.)
    markdown += "<a name=\"components\"></a>\n";
    markdown += "## Components\n";
    if (spec.components) {
        // Schemas
        if (spec.components.schemas) {
            markdown += "### Schemas\n";
            for (const [schemaName, schema] of Object.entries(spec.components.schemas)) {
                markdown += `#### ${schemaName}\n`;
                // markdown += ````json\n${JSON.stringify(schema, null, 2)}\n```\n`;
                markdown += "  ```json\n";
                markdown += `${JSON.stringify(schema, null, 2)}\n`;
                markdown += "  ```\n";
            }
        }

        // Security Schemes
        if (spec.components.securitySchemes) {
            markdown += "### Security Schemes\n";
            for (const [schemeName, scheme] of Object.entries(spec.components.securitySchemes)) {
                markdown += `#### ${schemeName}\n`;
                markdown += `- **Type:** ${scheme.type}\n`;
                markdown += `- **Description:** ${scheme.description || 'N/A'}\n`;
            }
        }
    }

    // Security Section
    markdown += "<a name=\"security\"></a>\n";
    markdown += "## Security\n";
    if (spec.security) {
      markdown += "**Global Security Requirements:**\n";
      spec.security.forEach(sec => {
        for (const [schemeName, scopes] of Object.entries(sec)) {
          markdown += `- **${schemeName}**: ${scopes?.join(', ') || 'No scopes defined'}\n`;
        }
      });
    }

    return markdown;
  } catch (error) {
    return `Error generating documentation: ${error.message}`;
  }
}

// Example usage:
// convertOpenAPIToMarkdown('https://petstore.swagger.io/v2/swagger.json')
//   .then(markdown => console.log(markdown))
//   .catch(err => console.error(err));

function showInputModal() {
    const modal = document.getElementById('input-modal');
    // const container = document.getElementById('export-preview-container');
    // const info = document.getElementById('export-info');

    // Reset and Set Content
    // container.innerHTML = '';
    // if (typeof content === 'string') {
    //     container.innerText = content; // For raw MD/HTML
    // } else {
    //     container.appendChild(content.cloneNode(true)); // For PDF/Image Preview
    // }

    // info.innerText = `Format: ${format.toUpperCase()}`;

    modal.style.display = 'block';
}

function loadSwagger() {
    const input = document.getElementById('swagger-input');

    input.value && convertOpenAPIToMarkdown(input.value)
        // .then(markdown => console.log(markdown))
        .then(addMDContent)
        .catch(err => console.error(err));

}

function addMDContent(newContent) {
    const textarea = document.getElementById('markdown-input');

    textarea.value += `\n${newContent}\n`;
    // Trigger preview update
    updatePreview();
}

function closeInputModal() {
    document.getElementById('input-modal').style.display = 'none';
    currentDownloadFn = null;
}
