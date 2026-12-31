import test from "node:test";
import assert from "node:assert/strict";
import {parsePracticeDart,practiceFeedback} from "../../src/shared/party-games/arcade-practice.js";
const darts=(...segments)=>segments.map(parsePracticeDart);
test("practice accepts legal 20-sector single/double/triple, bull and miss, rejects invented throws",()=>{
 for(let n=1;n<=20;n++)for(const ring of ["S","SI","SO","T","D"])assert.ok(parsePracticeDart(ring+n));
 for(const bad of ["S0","D21","T25","",null,"S99","BOGUS","20"])assert.equal(parsePracticeDart(bad),null);
 assert.deepEqual(darts("S20","D20","T20","SB","DB","MISS").map(d=>d.score),[20,40,60,25,50,0]);
});
test("practice target messages reflect game rules without mutating supplied darts",()=>{
 const shots=darts("S20","D20","MISS"),before=JSON.stringify(shots);
 assert.match(practiceFeedback("cannon-clash",shots)[2],/Kein Schaden/);
 assert.match(practiceFeedback("vault-cracker",shots)[1],/CODE OFFEN/);
 assert.match(practiceFeedback("vault-cracker",shots)[2],/nächster Code/);
 assert.deepEqual(practiceFeedback("vault-cracker",darts("T20","D20","MISS")).slice(1),["Im Match jetzt nächster Code; Übungswurf erfasst.","Im Match jetzt nächster Code; Übungswurf erfasst."]);assert.match(practiceFeedback("vault-cracker",darts("D20","T20","MISS"))[2],/wegen Überwerfens beendet/);
 assert.match(practiceFeedback("retro-combat",darts("S20","D10","T5"))[2],/BONUS/);
 assert.doesNotMatch(practiceFeedback("retro-combat",darts("S20","D20","T5"))[2],/BONUS/);
 assert.match(practiceFeedback("retro-combat",darts("S16","D8","T2"))[2],/HEILUNG.*BONUS/);
 assert.match(practiceFeedback("retro-combat",darts("MISS"))[0],/BLOCKIERT/);
 assert.match(practiceFeedback("mini-golf",darts("SI20","SO20","MISS"))[0],/kurzes Rollen/);
 assert.match(practiceFeedback("mini-golf",darts("SI20","SO20","MISS"))[1],/kräftiges Rollen/);
 assert.match(practiceFeedback("mini-golf",darts("SI20","SO20","MISS"))[2],/Ball bleibt liegen/);
 assert.equal(JSON.stringify(shots),before);
});
