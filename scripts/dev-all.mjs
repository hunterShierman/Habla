import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const backend = join(root, 'backend')
const frontend = join(root, 'frontend')
const windows = process.platform === 'win32'
const python = windows
  ? join(backend, '.venv', 'Scripts', 'python.exe')
  : join(backend, '.venv', 'bin', 'python')
const vite = join(frontend, 'node_modules', 'vite', 'bin', 'vite.js')

if (!existsSync(python) || !existsSync(vite)) {
  console.error('Set up backend/.venv and run npm install in frontend first. See README.md.')
  process.exit(1)
}

const children = []
let stopping = false

function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) {
    if (!child.pid) continue
    if (windows) {
      const killer = spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      })
      killer.on('error', () => child.kill())
      killer.on('exit', status => {
        if (status !== 0 && child.exitCode === null) child.kill()
      })
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM')
      } catch (error) {
        if (error.code !== 'ESRCH') throw error
      }
    }
  }
}

function start(name, command, args, cwd) {
  const child = spawn(command, args, { cwd, stdio: 'inherit', detached: !windows })
  children.push(child)
  child.on('error', error => {
    console.error(`${name} failed to start. ${error.message}`)
    stop(1)
  })
  child.on('exit', code => stop(code ?? 1))
}

process.on('SIGINT', () => stop(130))
process.on('SIGTERM', () => stop(143))

if (windows) {
  // Uvicorn sends Ctrl+C during reload on Windows. Give it its own console.
  const launch = spawnSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-Command',
    "$ErrorActionPreference = 'Stop'; Start-Process powershell.exe -WorkingDirectory (Get-Location).Path -ArgumentList '-NoProfile', '-NoExit', '-Command', '.\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --reload'",
  ], { cwd: backend, stdio: 'inherit', windowsHide: true })
  if (launch.error || launch.status !== 0) {
    console.error('Could not open the FastAPI PowerShell window.', launch.error?.message ?? '')
    process.exit(1)
  }
} else {
  start('FastAPI', python, ['-m', 'uvicorn', 'app.main:app', '--reload'], backend)
}
start('Vite', process.execPath, [vite], frontend)
