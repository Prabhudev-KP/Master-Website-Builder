import {fixturePrincipals,tenantPort} from '../packages/tenant/policy.ts';
import {TenantStore} from '../packages/tenant/store.ts';
import {TenantSessions} from '../packages/tenant/sessions.ts';
import {createTenantWorker} from '../packages/tenant/worker.ts';
import {cafe,portfolio} from '../fixtures/projects.ts';
const store=new TenantStore(),sessions=new TenantSessions(fixturePrincipals);
store.create(fixturePrincipals[0]!,'alpha',{...portfolio,title:'Alpha synthetic portfolio'});
store.create(fixturePrincipals[4]!,'beta',{...cafe,title:'Beta synthetic café'});
const server=createTenantWorker(store,sessions);
server.once('error',()=>{console.error('Local tenant worker could not bind the local port.');store.close();process.exitCode=1;});
server.listen(tenantPort,'127.0.0.1',()=>{
 console.log('Local SYNTHETIC TEST worker (memory-only; no real client data) at http://127.0.0.1:'+tenantPort);
 for(const principal of fixturePrincipals)console.log(principal.id+': '+sessions.issue(principal.id));
 console.log('Choose one token in Tenant access lab. Sessions expire after 30 minutes and disappear on restart. Ctrl+C discards this test database.');
});
