import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

export function protect(value,decrypt=false) {
  if(process.platform!=='win32')throw new Error('Armazenamento local exige DPAPI do Windows.');
  const script=decrypt
    ? '$s=ConvertTo-SecureString ([Console]::In.ReadToEnd());$p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s);try{[Console]::Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($p))}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}'
    : '$s=ConvertTo-SecureString ([Console]::In.ReadToEnd()) -AsPlainText -Force;[Console]::Write((ConvertFrom-SecureString $s))';
  const bootstrap="$ErrorActionPreference='Stop';[Console]::InputEncoding=[Text.Encoding]::UTF8;[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);";
  const env={...process.env,PSModulePath:path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/Modules')};
  try{return execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',bootstrap+script],{input:value,encoding:'utf8',windowsHide:true,timeout:10000,env,stdio:['pipe','pipe','pipe']});}
  catch{throw new Error('Falha no armazenamento protegido DPAPI.');}
}
export function createStore(directory) {
  function target(name){if(!/^[a-z][a-z0-9-]*$/.test(name))throw new Error('Nome de registro inválido.');return path.join(directory,name+'.dpapi');}
  return {
    async save(name,value){const file=target(name);await fs.mkdir(directory,{recursive:true});await fs.writeFile(file+'.tmp',protect(JSON.stringify(value)),{mode:0o600});await fs.rename(file+'.tmp',file);},
    async load(name){try{return JSON.parse(protect(await fs.readFile(target(name),'utf8'),true));}catch(error){if(error.code==='ENOENT')throw new Error('Registro protegido ausente; configure a conexão.');throw new Error('Falha ao recuperar registro protegido.');}}
  };
}
