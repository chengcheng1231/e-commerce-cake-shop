import Link from 'next/link';
import { en } from '../locales/en';
import './catalog.css';

export default function Home() {
  return (
    <main className="catalog">
      <h1>{en.title}</h1>
      <Link href="/products">{en.browse}</Link>
    </main>
  );
}
