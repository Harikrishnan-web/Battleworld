// Show a clear startup error instead of leaving "Connecting" on a missing import.
import('./god.js?v=10.2').catch(error=>{
 console.error('Battleworld startup failed:',String(error?.message||'Module loading error').replace(/AIza[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[redacted]').replace(/https?:\/\/\S+/g,'[redacted]'));
 const connection=document.getElementById('connection');connection.textContent='Startup error';connection.dataset.state='error';
 const empty=document.getElementById('emptyWorld');empty.hidden=false;empty.querySelector('h1').textContent='Battleworld could not load';empty.querySelector('p').textContent='Check that the existing firebase.js and all V10.2 files are in the deployed public directory, then refresh. Open the browser console for details.';
 document.getElementById('footerMode').textContent='Startup error';
});
