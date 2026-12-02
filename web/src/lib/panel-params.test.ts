import { describe, expect, it } from 'vitest';
import { readPanelParams } from './panel-params';

describe('readPanelParams', () => {
  it('reads the open employee and the add form from the URL', () => {
    const query = new URLSearchParams('employee=abc&form=add');

    expect(readPanelParams(query)).toEqual({ employee: 'abc', form: 'add' });
  });

  it('reads the edit form of an open employee', () => {
    const query = new URLSearchParams('employee=abc&form=edit');

    expect(readPanelParams(query)).toEqual({ employee: 'abc', form: 'edit' });
  });

  it('ignores the edit form when there is no employee to edit', () => {
    expect(readPanelParams(new URLSearchParams('form=edit'))).toEqual({
      employee: null,
      form: null,
    });
  });

  it('ignores a form value that is not allowed, and an empty employee', () => {
    expect(readPanelParams(new URLSearchParams('employee=&form=delete'))).toEqual({
      employee: null,
      form: null,
    });
  });

  it('has nothing open without the parameters', () => {
    expect(readPanelParams(new URLSearchParams('search=rao'))).toEqual({
      employee: null,
      form: null,
    });
  });
});
