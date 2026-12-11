import { useNavigate } from 'react-router';

/** The router's navigate, which React Aria's links call. */
export const useApp = () => {
  const navigate = useNavigate();
  // React Aria wants a navigate that returns nothing; the router's may return a promise of nothing.
  return { navigate: (path: string) => void navigate(path) };
};
