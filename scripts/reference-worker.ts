import {createReferenceWorker,newReferenceWorkerToken} from '../packages/reference/urlWorker.ts';
import {referenceWorkerPort} from '../packages/reference/url.ts';
const token=newReferenceWorkerToken();
const server=createReferenceWorker(token);
server.once('error',()=>{console.error('Reference worker could not bind its local port. Stop any existing worker and retry.');process.exitCode=1;});
server.listen(referenceWorkerPort,'127.0.0.1',()=>{
 console.log('Reference worker running at http://127.0.0.1:'+referenceWorkerPort+' (local only).');
 console.log('Paste this one-time session token into Reference Lab: '+token);
 console.log('Stop this process with Ctrl+C. The token changes on restart. No source is stored.');
});
