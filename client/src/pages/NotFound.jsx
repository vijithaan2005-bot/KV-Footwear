import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="section grid min-h-[60vh] place-items-center text-center">
      <div><p className="text-8xl font-extrabold gold-text">404</p><h1 className="mt-2 text-3xl font-bold">This pair has walked away</h1><p className="mt-2 text-beige/70">The page you are looking for does not exist.</p><Link to="/" className="btn-primary mt-6">Back to home</Link></div>
    </div>
  );
}
