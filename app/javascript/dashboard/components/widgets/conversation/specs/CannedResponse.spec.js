import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { createStore } from 'vuex';
import VueDOMPurifyHTML from 'vue-dompurify-html';
import { domPurifyConfig } from 'shared/helpers/HTMLSanitizer';
import CannedResponse from '../CannedResponse.vue';

const markup = '<form><input name=field></form><img src=x>';

// The picker renders its content once mounted, so wait a tick before querying it
const mountPicker = async ({
  searchKey = '',
  contactName = 'Jane Doe',
} = {}) => {
  const store = createStore({
    getters: {
      getCannedResponses: () => [
        {
          id: 1,
          short_code: 'greet',
          content: 'Hello {{contact.name}}, thanks for writing in.',
        },
      ],
      getUIFlags: () => ({ fetchingList: false }),
      'accounts/isRTL': () => false,
    },
    actions: { getCannedResponse: () => {} },
  });

  const wrapper = mount(CannedResponse, {
    props: { searchKey, variables: { 'contact.name': contactName } },
    global: {
      plugins: [store, [VueDOMPurifyHTML, domPurifyConfig]],
      stubs: { teleport: true },
    },
  });
  await nextTick();
  return wrapper;
};

const listItem = wrapper => wrapper.find('li');

describe('CannedResponse', () => {
  it('does not match the contact name filled into a variable', async () => {
    const wrapper = await mountPicker({ searchKey: 'jane' });
    expect(listItem(wrapper).exists()).toBe(false);
  });

  it('highlights the search term in the title and preview', async () => {
    const wrapper = await mountPicker({ searchKey: 'hello' });

    const highlights = listItem(wrapper)
      .findAll('.text-n-blue-text')
      .map(node => node.text());
    expect(highlights).toEqual(['Hello']);
    expect(wrapper.text()).toContain('Hello Jane Doe, thanks for writing in.');
  });

  it.each(['', 'hello'])(
    'renders markup in variable values as text (search: "%s")',
    async searchKey => {
      const wrapper = await mountPicker({ searchKey, contactName: markup });

      const item = wrapper.find('.prose');
      expect(item.find('form').exists()).toBe(false);
      expect(item.find('input').exists()).toBe(false);
      expect(item.find('img').exists()).toBe(false);
      expect(item.text()).toContain(markup);
    }
  );
});
