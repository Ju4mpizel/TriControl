import { useNavigate } from 'react-router';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Screen from '../../components/ui/Screen.jsx';

/**
 * Pantalla para cuando lo que se busca no existe o no te corresponde.
 * @param {{ message: string }} props
 */
export default function NotFound({ message }) {
  const navigate = useNavigate();
  return (
    <Screen className="justify-center">
      <EmptyState
        action={
          <Button size="md" variant="white" onClick={() => navigate('/eventos', { replace: true })}>
            Ir a mis eventos
          </Button>
        }
      >
        {message}
      </EmptyState>
    </Screen>
  );
}
