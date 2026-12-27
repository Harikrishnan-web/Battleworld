// Copy only the shared modules into the Functions deployment package.
// The browser engine remains the single source of truth.
import { cp, mkdir, copyFile } from 'node:fs/promises';
const src=new URL('../public/',import.meta.url), dest=new URL('./shared/',import.meta.url);
await mkdir(dest,{recursive:true});
await copyFile(new URL('environment.js',src),new URL('environment.js',dest));
await cp(new URL('agents/',src),new URL('agents/',dest),{recursive:true});
