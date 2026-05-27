import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const files = [
    'foto-erik.jpg',
    'foto-gabriel.jpg',
    'foto-juliana.jpg',
    'foto-laura.jpg',
    'foto-sandro.jpg',
    'foto-yanci.jpg',
    'hero-bg.jpg',
    'post1.jpg',
    'post2.jpg',
    'post3.jpg',
    'logo-icon-white.png'
];

async function optimize() {
    for (const file of files) {
        if (!fs.existsSync(file)) continue;
        const name = path.parse(file).name;
        
        let width = undefined;
        let quality = 80;
        let format = 'webp';

        if (file === 'hero-bg.jpg') {
            width = 1920; 
            quality = 70;
        } else if (file.startsWith('foto-')) {
            width = 300; 
            quality = 80;
        } else if (file.startsWith('post')) {
            width = 800; 
            quality = 80;
        } else if (file === 'logo-icon-white.png') {
            width = 300;
            quality = 90;
        }

        await sharp(file)
            .resize(width)
            .webp({ quality })
            .toFile(`${name}.webp`);
            
        console.log(`Optimized ${file} -> ${name}.webp`);
    }
}

optimize().catch(console.error);
