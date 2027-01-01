import {createHash,randomBytes} from 'node:crypto';
import {tenantLimits,type Principal,type TenantSessionProvider} from './policy.ts';
// Synthetic, random, server-issued bearer sessions. Only a token digest is stored.
// Memberships are resolved from the trusted directory on each use.
const digest=(token:string)=>createHash('sha256').update(token).digest('hex');
export class TenantSessions implements TenantSessionProvider{
 readonly #directory:Map<string,Principal>;
 readonly #active=new Map<string,{principalId:string;expiresAt:number}>();
 readonly #now:()=>number;
 constructor(principals:readonly Principal[],now:()=>number=Date.now){this.#directory=new Map(principals.map(p=>[p.id,structuredClone(p)]));this.#now=now;}
 issue(principalId:string){
  if(!this.#directory.has(principalId))throw Error('Unknown fixture principal.');
  const now=this.#now();for(const [key,session] of this.#active)if(session.expiresAt<=now)this.#active.delete(key);
  if(this.#active.size>=64)throw Error('Local session limit reached.');
  const token=randomBytes(32).toString('hex');this.#active.set(digest(token),{principalId,expiresAt:now+tenantLimits.sessionMs});return token;
 }
 authenticate(token:string):Principal|null{
  if(!/^[a-f0-9]{64}$/.test(token))return null;
  const key=digest(token),session=this.#active.get(key);
  if(!session||session.expiresAt<=this.#now()){this.#active.delete(key);return null;}
  const p=this.#directory.get(session.principalId);return p?structuredClone(p):null;
 }
 revoke(token:string){if(/^[a-f0-9]{64}$/.test(token))this.#active.delete(digest(token));}
}
