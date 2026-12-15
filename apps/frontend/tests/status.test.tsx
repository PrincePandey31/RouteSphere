import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { StatusPanel } from '../app/status-panel';
import type { PlatformStatus } from '@routesphere/contracts';
afterEach(cleanup);
const state: PlatformStatus = {name:'RouteSphere',phase:1,aiEnabled:false,status:'ready',checks:{postgres:'up',redis:'up',route:'up',tracking:'up',ai:'up'}};
describe('status panel', () => {
  it('renders ready services and disabled inference', () => {render(<StatusPanel data={state}/>); expect(screen.getByText('All dependencies ready')).toBeTruthy(); expect(screen.getAllByText('Online')).toHaveLength(5); expect(screen.getByText(/AI inference disabled/)).toBeTruthy();});
  it('renders degraded status', () => {render(<StatusPanel data={{...state,status:'degraded',checks:{...state.checks,redis:'down'}}}/>); expect(screen.getByText('Degraded')).toBeTruthy(); expect(screen.getByText('Offline')).toBeTruthy();});
});
