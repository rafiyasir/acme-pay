import { useNavigate } from 'react-router';
import { SEARCH_BOX_ID } from '@/components/search-box';

// Puts the cursor in the search box, from any page.
export function useOpenSearch() {
  const navigate = useNavigate();

  return function openSearch() {
    const searchBox = document.getElementById(SEARCH_BOX_ID);
    if (searchBox) {
      searchBox.focus();
    } else {
      // Only People has the box. It takes the focus when it appears.
      navigate('/people', { state: { focusSearch: true } });
    }
  };
}
