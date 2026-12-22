import { reloadOnStaleChunk } from './reloadOnStaleChunk';

it('recarrega uma vez e não entra em laço', () => {
  sessionStorage.clear();
  const reload = vi.fn();
  reloadOnStaleChunk(reload);
  reloadOnStaleChunk(reload);
  expect(reload).toHaveBeenCalledTimes(1);
});
