import type { ImageMetadata } from 'astro';
import type { ProductId } from './catalog';
import gayoAceh from '../assets/products/gayo-aceh.jpg';
import torajaSapan from '../assets/products/toraja-sapan.jpg';
import kintamaniHoney from '../assets/products/kintamani-honey.jpg';
import floresBajawa from '../assets/products/flores-bajawa.jpg';
import cafeStarter from '../assets/products/cafe-starter.jpg';
import bisnis20kg from '../assets/products/bisnis-20kg.jpg';

export const productImages: Record<ProductId, ImageMetadata> = {
  'gayo-aceh': gayoAceh,
  'toraja-sapan': torajaSapan,
  'kintamani-honey': kintamaniHoney,
  'flores-bajawa': floresBajawa,
  'cafe-starter': cafeStarter,
  'bisnis-20kg': bisnis20kg,
};
