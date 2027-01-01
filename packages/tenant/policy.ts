import type {Project} from '../schema/index.ts';
// Provider-neutral tenant policy. The server supplies the principal and memberships;
// a browser may demonstrate this matrix but cannot grant itself a role.
export const tenantRoles=['owner','editor','publisher','operator'] as const;
export type TenantRole=typeof tenantRoles[number];
export const tenantActions=['draft:list','draft:read','draft:create','draft:update','recovery:export','recovery:restore'] as const;
export type TenantAction=typeof tenantActions[number];
export type Membership={tenantId:string;role:TenantRole};
export type Principal={id:string;memberships:Membership[];platformRole?:'platform-owner'|'catalogue-maintainer'};
export const rolePermissions:Readonly<Record<TenantRole,readonly TenantAction[]>>={
 owner:tenantActions,editor:['draft:list','draft:read','draft:create','draft:update'],publisher:['draft:list','draft:read'],operator:[]
};
export const roleLabels:Record<TenantRole,string>={owner:'Tenant owner',editor:'Project editor',publisher:'Publisher (review only)',operator:'Site operator'};
export const tenantLimits={draftBytes:256_000,draftsPerTenant:12,requestBytes:3_200_000,sessionMs:30*60_000} as const;
export const tenantPort=47822;
export const tenantEndpoint='http://127.0.0.1:'+tenantPort;
export const tenantOrigins=['http://127.0.0.1:5173','http://localhost:5173'] as const;
export function tenantOriginAllowed(origin:string,topLevel:boolean){return topLevel&&tenantOrigins.some(o=>o===origin);}
export function membershipRole(principal:Principal,tenantId:string):TenantRole|undefined{
 const matches=principal.memberships.filter(m=>m.tenantId===tenantId);
 return matches.length===1&&tenantRoles.includes(matches[0]!.role)?matches[0]!.role:undefined;
}
export function roleAllows(role:TenantRole,action:TenantAction){return Object.hasOwn(rolePermissions,role)&&rolePermissions[role].includes(action);}
export function tenantAccess(principal:Principal,tenantId:string,action:TenantAction):'allowed'|'not-found'|'forbidden'{
 const role=membershipRole(principal,tenantId);return role===undefined?'not-found':roleAllows(role,action)?'allowed':'forbidden';
}
// Synthetic local fixture identities only; never use these as production users.
export const fixturePrincipals:readonly Principal[]=[
 {id:'alpha-owner',memberships:[{tenantId:'alpha',role:'owner'}]},
 {id:'alpha-editor',memberships:[{tenantId:'alpha',role:'editor'}]},
 {id:'alpha-publisher',memberships:[{tenantId:'alpha',role:'publisher'}]},
 {id:'alpha-operator',memberships:[{tenantId:'alpha',role:'operator'}]},
 {id:'beta-owner',memberships:[{tenantId:'beta',role:'owner'}]},
 {id:'platform-maintainer',memberships:[],platformRole:'catalogue-maintainer'}
];

export type DraftSummary={id:string;title:string;revision:number;updatedAt:string};
export type TenantDraft=DraftSummary&{project:Project};
export type TenantRecovery={format:'mwb-tenant-recovery';version:1;tenantId:string;exportedAt:string;projects:Project[]};

// Server adapters may be synchronous (local SQLite) or asynchronous (remote DB).
// Identity resolution and storage are separate contracts.
type Awaitable<T>=T|Promise<T>;
export interface TenantDraftBackend{
 list(principal:Principal,tenant:string):Awaitable<DraftSummary[]>;
 read(principal:Principal,tenant:string,id:string):Awaitable<TenantDraft>;
 create(principal:Principal,tenant:string,input:unknown):Awaitable<TenantDraft>;
 update(principal:Principal,tenant:string,id:string,expectedRevision:number,input:unknown):Awaitable<TenantDraft>;
 recovery(principal:Principal,tenant:string):Awaitable<TenantRecovery>;
 restore(principal:Principal,tenant:string,input:unknown):Awaitable<DraftSummary[]>;
}
export interface TenantSessionProvider{
 authenticate(token:string):Awaitable<Principal|null>;
 revoke(token:string):Awaitable<void>;
}
export class TenantFault extends Error{
 readonly status:number;
 constructor(status:number,message:string){super(message);this.status=status;}
}
export function requireTenantPermission(p:Principal,t:string,action:TenantAction){
 const access=tenantAccess(p,t,action);if(access==='not-found')throw new TenantFault(404,'Resource not found.');if(access==='forbidden')throw new TenantFault(403,'This tenant role cannot perform that operation.');
}
