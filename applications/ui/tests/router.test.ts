import { describe, it, expect } from 'vitest';
import { router } from '../src/routes';

describe('App Router (src/routes)', () => {
  it('should be initialized via createBrowserRouter', () => {
    expect(router).toBeDefined();
    expect(router.routes).toBeDefined();
    expect(router.routes.length).toBeGreaterThan(0);
  });

  it('should define root route with children for all 17 dashboard pages', () => {
    const rootRoute = router.routes[0];
    expect(rootRoute.path).toBe('/');
    expect(rootRoute.children).toBeDefined();

    const paths = (rootRoute.children || []).map(
      (child: any) => child.path || (child.index ? 'index' : ''),
    );
    const expected = [
      'overview',
      'visualizations',
      'visualizations/advanced',
      'maps',
      'maps/advanced',
      'data-explorer',
      'data-grid',
      'calendar',
      'timeline',
      'flow',
      'data-status',
      'reports',
      'simulator',
      'policy-brief',
      'equity-studio',
      'budget-analytics',
      'comparator',
    ];
    for (const routePath of expected) {
      expect(paths).toContain(routePath);
    }
  });
});
