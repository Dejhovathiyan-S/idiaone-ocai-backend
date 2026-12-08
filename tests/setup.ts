import { ChildProcess, spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';

let mongodProc: ChildProcess | undefined;
let tempDbDir: string | undefined;
let memoryServerStop: (() => Promise<void>) | undefined;

const waitForPort = (port: number, host = '127.0.0.1', timeoutMs = 15000): Promise<void> =>
  new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      const socket = net.createConnection({ port, host });
      socket.once('connect', () => {
        socket.end();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for MongoDB on ${host}:${port}`));
        } else {
          setTimeout(check, 150);
        }
      });
    };
    check();
  });

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-ocai-2026';

  if (process.env.TEST_MONGODB_URI) {
    await mongoose.connect(process.env.TEST_MONGODB_URI);
    return;
  }

  const systemCandidates = ['/opt/homebrew/bin/mongod', '/usr/local/bin/mongod', '/usr/bin/mongod'];
  const systemBinary = systemCandidates.find((p) => fs.existsSync(p));

  if (systemBinary) {
    const port = 27199;
    const baseTmp = fs.existsSync('/tmp') ? '/tmp' : os.tmpdir();
    tempDbDir = fs.mkdtempSync(path.join(baseTmp, 'ocai-jest-mongo-'));
    mongodProc = spawn(
      systemBinary,
      ['--dbpath', tempDbDir, '--port', String(port), '--bind_ip', '127.0.0.1', '--quiet'],
      { stdio: ['ignore', 'ignore', 'pipe'] }
    );
    mongodProc.stderr?.on('data', (chunk) => {
      console.error('[mongod stderr]', chunk.toString());
    });
    await waitForPort(port);
    await mongoose.connect(`mongodb://127.0.0.1:${port}/ocai_awards_2026_test`);
  } else {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const server = await MongoMemoryServer.create();
    memoryServerStop = async () => {
      await server.stop();
    };
    await mongoose.connect(server.getUri());
  }
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (memoryServerStop) {
    await memoryServerStop();
  }
  if (mongodProc) {
    mongodProc.kill('SIGTERM');
  }
  if (tempDbDir && fs.existsSync(tempDbDir)) {
    fs.rmSync(tempDbDir, { recursive: true, force: true });
  }
});
