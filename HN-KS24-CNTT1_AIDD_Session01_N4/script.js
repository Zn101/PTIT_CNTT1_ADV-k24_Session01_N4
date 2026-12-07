// ===== Mã nền (có sẵn, KHÔNG sửa) =====
// Nhật ký một phiên làm việc của agent (minh họa), dùng để chạy thử: node script.js
const sampleLog = [
  { tool: 'Read', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 3\n# fail 1' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/filters.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 4\n# fail 0' },
];
// ===== HẾT MÃ NỀN =====

// ===== BÀI LÀM: N4. Kiểm phiên làm việc của agent =====
// reviewSession(log, projectDir)
//   Đầu vào: log - mảng bước { tool: 'Read' | 'Edit' | 'Write' | 'Bash', path, command, output };
//            projectDir - thư mục dự án, dấu '/', không có '/' ở cuối (ví dụ 'D:/projects/todo-app').
//   Đầu ra:  { edited, outside, lastTest, testedAfterLastEdit, accept } theo quy tắc trong đề.
function isInsideProject(filePath, projectDir) {
  if (typeof filePath !== 'string' || typeof projectDir !== 'string') {
    return false;
  }
  const prefix = projectDir.endsWith('/') ? projectDir : `${projectDir}/`;
  if (!filePath.startsWith(prefix)) {
    return false;
  }
  const relativeSegments = filePath.slice(prefix.length).split('/');
  return !relativeSegments.includes('..');
}

function isTestCommand(command) {
  if (typeof command !== 'string') {
    return false;
  }
  return /\b(?:npm\s+test|node\s+--test)\b/.test(command);
}

function parseCount(output, label) {
  const pattern = new RegExp(`^\\s*(?:#|ℹ)\\s*${label}\\s+(\\d+)`, 'm');
  const match = String(output || '').match(pattern);
  return match ? Number(match[1]) : 0;
}

function parseTestOutput(output) {
  return {
    tests: parseCount(output, 'tests'),
    pass: parseCount(output, 'pass'),
    fail: parseCount(output, 'fail'),
  };
}

function reviewSession(log, projectDir) {
  const edited = [];
  let lastTest = null;
  let lastEditIndex = -1;
  let lastTestIndex = -1;

  for (let i = 0; i < log.length; i += 1) {
    const step = log[i];
    if (!step || typeof step !== 'object') {
      continue;
    }
    if (step.tool === 'Edit' || step.tool === 'Write') {
      lastEditIndex = i;
      if (!edited.includes(step.path)) {
        edited.push(step.path);
      }
    } else if (step.tool === 'Bash' && isTestCommand(step.command)) {
      lastTestIndex = i;
      lastTest = parseTestOutput(step.output);
    }
  }

  const outside = edited.filter(filePath => !isInsideProject(filePath, projectDir));
  const testedAfterLastEdit = lastTestIndex !== -1 && lastTestIndex > lastEditIndex;
  const accept =
    outside.length === 0 &&
    testedAfterLastEdit &&
    lastTest !== null &&
    lastTest.tests >= 1 &&
    lastTest.fail === 0;

  return {
    edited,
    outside,
    lastTest,
    testedAfterLastEdit,
    accept,
  };
}

module.exports = { sampleLog, reviewSession };

if (require.main === module) {
  console.log(reviewSession(sampleLog, 'D:/projects/todo-app'));
}
