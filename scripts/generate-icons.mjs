import fs from 'node:fs';
import {png} from './png.mjs';
const front=['BBBBBBHH','SDDDDDDH','SDWDDDDH','SDDWDDDH','SDWDDDDH','SDDDCCDH','SBBBBBBH','SSSSSSSS'];
const colors={B:[125,151,179,255],H:[216,234,248,255],S:[65,85,110,255],D:[15,27,42,255],W:[239,249,255,255],C:[67,223,140,255]};
fs.writeFileSync('src/appmeta/icon_front_8x8.png',png(8,8,front.flatMap(row=>[...row].flatMap(c=>colors[c]))));
const back=['###########','#.........#','#..#......#','#...#.....#','#....#....#','#...#.....#','#..#......#','#.....###.#','#.........#','###########','###########'];
fs.writeFileSync('src/appmeta/icon_back_11x11.png',png(11,11,back.flatMap(row=>[...row].flatMap(c=>c==='#'?[136,136,136,255]:[0,0,0,0]))));
