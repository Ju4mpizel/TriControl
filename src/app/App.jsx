import { MotionConfig } from 'motion/react';
import { RouterProvider } from 'react-router';
import { router } from './router.jsx';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
    </MotionConfig>
  );
}
