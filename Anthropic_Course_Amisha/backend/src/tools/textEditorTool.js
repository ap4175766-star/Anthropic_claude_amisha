// tools/textEditorTool.js — equivalent of TextEditorTool class in 005_text_editor_tool.ipynb
import fs from 'fs';
import path from 'path';

class TextEditorTool {
  constructor(baseDir = process.cwd()) {
    this.baseDir = baseDir;
    this.backupDir = path.join(baseDir, '.backups');
    if (!fs.existsSync(this.backupDir)) fs.mkdirSync(this.backupDir, { recursive: true });
    // In-memory virtual files for safe sandbox use
    this._virtualFiles = {};
  }

  _validatePath(filePath) {
    const abs = path.normalize(path.join(this.baseDir, filePath));
    if (!abs.startsWith(this.baseDir)) throw new Error(`Access denied: outside allowed directory`);
    return abs;
  }

  _backupFile(filePath) {
    if (!this._virtualFiles[filePath]) return '';
    const backupKey = `${filePath}.${Date.now()}`;
    this._virtualFiles[backupKey] = this._virtualFiles[filePath];
    return backupKey;
  }

  // view command
  view(filePath, viewRange = null) {
    if (!this._virtualFiles[filePath]) {
      // Try real filesystem as fallback
      try {
        const abs = this._validatePath(filePath);
        if (fs.existsSync(abs)) {
          this._virtualFiles[filePath] = fs.readFileSync(abs, 'utf-8');
        } else {
          return `File not found: ${filePath}`;
        }
      } catch {
        return `File not found: ${filePath}`;
      }
    }

    const content = this._virtualFiles[filePath];
    const lines = content.split('\n');

    if (viewRange) {
      const [start, end] = viewRange;
      const slice = end === -1 ? lines.slice(start - 1) : lines.slice(start - 1, end);
      return slice.map((line, i) => `${start + i}: ${line}`).join('\n');
    }
    return lines.map((line, i) => `${i + 1}: ${line}`).join('\n');
  }

  // create command
  create(filePath, fileText) {
    this._backupFile(filePath);
    this._virtualFiles[filePath] = fileText;
    return `File created: ${filePath}`;
  }

  // str_replace command
  strReplace(filePath, oldStr, newStr) {
    if (!this._virtualFiles[filePath]) return `File not found: ${filePath}`;
    const content = this._virtualFiles[filePath];
    const count = content.split(oldStr).length - 1;
    if (count === 0) return `String not found in ${filePath}`;
    if (count > 1) return `Multiple matches found (${count}). Please make old_str more specific.`;
    this._backupFile(filePath);
    this._virtualFiles[filePath] = content.replace(oldStr, newStr);
    return `Successfully replaced text in ${filePath}`;
  }

  // insert command
  insert(filePath, insertLine, newStr) {
    if (!this._virtualFiles[filePath]) return `File not found: ${filePath}`;
    this._backupFile(filePath);
    const lines = this._virtualFiles[filePath].split('\n');
    lines.splice(insertLine, 0, newStr);
    this._virtualFiles[filePath] = lines.join('\n');
    return `Inserted text at line ${insertLine} in ${filePath}`;
  }

  // undo_edit command
  undoEdit(filePath) {
    const backupKeys = Object.keys(this._virtualFiles)
      .filter(k => k.startsWith(`${filePath}.`))
      .sort().reverse();
    if (!backupKeys.length) return `No backup found for ${filePath}`;
    this._virtualFiles[filePath] = this._virtualFiles[backupKeys[0]];
    delete this._virtualFiles[backupKeys[0]];
    return `Restored ${filePath} from backup`;
  }

  // Get all virtual files (for frontend display)
  listFiles() {
    return Object.keys(this._virtualFiles).filter(k => !k.match(/\.\d+$/));
  }

  getFile(filePath) {
    return this._virtualFiles[filePath] ?? null;
  }
}

export default TextEditorTool;

// Process tool call from Claude — equivalent of run_tool() / run_tools()
export function runTextEditorTool(tool, toolInput) {
  const { command, path: filePath, view_range, old_str, new_str, file_text, insert_line } = toolInput;
  switch (command) {
    case 'view':        return tool.view(filePath, view_range);
    case 'create':      return tool.create(filePath, file_text);
    case 'str_replace': return tool.strReplace(filePath, old_str, new_str);
    case 'insert':      return tool.insert(filePath, insert_line, new_str);
    case 'undo_edit':   return tool.undoEdit(filePath);
    default: throw new Error(`Unknown text editor command: ${command}`);
  }
}

// The built-in text editor tool schema (matches Claude's native tool)
export const textEditorSchema = {
  type: 'text_editor_20250728',
  name: 'str_replace_based_edit_tool',
};
