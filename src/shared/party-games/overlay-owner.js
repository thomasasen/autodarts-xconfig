// Only one local arcade overlay can own a document at a time. This also
// prevents competing scoped :has() isolation rules on simultaneous open calls.
const owners=new WeakMap();
export function claimPartyGameOverlay(documentRef,root){const current=owners.get(documentRef);if(current&&current!==root&&documentRef.contains(current)){return false;}owners.set(documentRef,root);return true;}
export function releasePartyGameOverlay(documentRef,root){if(owners.get(documentRef)===root)owners.delete(documentRef);}
