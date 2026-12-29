const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createJourney,directKm}=require("../season-map.js");
test("route requires arrival and previous stadium wins",()=>{
 const j=createJourney(4);
 assert.equal(j.status(0),"available");assert.equal(j.status(2),"locked");
 assert.equal(j.arrive(1),false);assert.equal(j.complete(0),false);
 for(let i=0;i<4;i++){assert(j.arrive(i));assert(j.complete(i));assert.equal(j.points(),3*(i+1));assert.equal(j.status(i),"completed");}
 assert(j.finished());assert.equal(j.arrive(4),false);
 j.reset();assert.equal(j.points(),0);assert.equal(j.status(0),"available");
});
test("distances are symmetric and a direct geographic distance",()=>{
 const a={lat:56.505,lon:21.011},b={lat:56.65,lon:23.713};
 assert.equal(directKm(a,a),0);assert.equal(directKm(a,b),directKm(b,a));assert(directKm(a,b)>150&&directKm(a,b)<180);
});
