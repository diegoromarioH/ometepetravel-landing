import React from 'react';
const paths={"Hotel":"M3 11Q12 1 21 11M6 9V21H18V9M10 21V15Q12 12 14 15V21","Bike":"M6 18L10 9L15 18H6M15 18L18 7H21M8 9H5M18 7L20 18","Ship":"M3 13H21L17 19H7ZM8 13V7H17V13M11 7V3H15M2 22Q5 19 8 22T14 22T20 22","MapPin":"M12 22Q3 13 3 9A9 9 0 0 1 21 9Q21 13 12 22ZM15 9Q15 5 11 6Q7 8 10 12Q14 14 16 10","Mountain":"M2 21L10 4Q11 2 12 5L16 12L18 9L23 21ZM7 10L11 12L14 9","Utensils":"M3 13Q4 21 12 21T21 13ZM7 10Q4 6 8 3M12 10Q9 6 13 3M17 10Q14 6 18 3","Compass":"M17 7L14 14L7 17L10 10Z","Camera":"M3 8H7L9 5H15L17 8H21V20H3Z","Waves":"M2 7Q7 2 12 7T22 7M2 13Q7 8 12 13T22 13M2 19Q7 14 12 19T22 19","Footprints":"M13 8L10 15L5 22M10 15L16 22M13 8L18 13L22 14M13 8L7 10L3 15","Landmark":"M19 18Q24 5 13 3Q2 1 2 12Q2 22 12 21Q20 20 18 11Q16 6 10 8Q5 10 9 15Q12 17 14 13"};
function make(name){return function OrigenIcon({size=24,strokeWidth=1.8,color='currentColor',...props}){return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]}/>{name==='Bike'&&<><circle cx="6" cy="18" r="4"/><circle cx="20" cy="18" r="3"/></>}{name==='Compass'&&<circle cx="12" cy="12" r="10"/>}{name==='Camera'&&<circle cx="12" cy="14" r="4"/>}{name==='Footprints'&&<circle cx="14" cy="4" r="2"/>}</svg>}}
export const Hotel=make('Hotel');
export const Bike=make('Bike');
export const Ship=make('Ship');
export const MapPin=make('MapPin');
export const Mountain=make('Mountain');
export const Utensils=make('Utensils');
export const Compass=make('Compass');
export const Camera=make('Camera');
export const Waves=make('Waves');
export const Footprints=make('Footprints');
export const Landmark=make('Landmark');