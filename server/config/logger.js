import path from 'node:path'
import { fileURLToPath } from 'node:url'
import winston from 'winston'
import DailyRotateFile from 'winston-daily-rotate-file'

const logsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../logs')

const logFormat = winston.format.printf(({ timestamp, level, message, stack }) => {
  return `[${timestamp}] ${level.toUpperCase()}: ${stack || message}`
})

const baseFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  logFormat,
)

const consoleTransport = new winston.transports.Console({
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    logFormat,
  ),
})

const errorTransport = new DailyRotateFile({
  level: 'error',
  dirname: logsDir,
  filename: 'error-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '30d',
})

function createCategoryLogger(prefix, maxFiles = '14d') {
  return winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: baseFormat,
    transports: [
      consoleTransport,
      new DailyRotateFile({
        dirname: logsDir,
        filename: `${prefix}-%DATE%.log`,
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize: '20m',
        maxFiles,
      }),
      errorTransport,
    ],
  })
}

export const logger = createCategoryLogger('app')
export const authLogger = createCategoryLogger('auth', '30d')
export const httpLogger = createCategoryLogger('http')
export const socketLogger = createCategoryLogger('socket')
export const eventLogger = createCategoryLogger('events')

export default logger
