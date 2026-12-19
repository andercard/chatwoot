<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseBubble from './Base.vue';
import Icon from 'next/icon/Icon.vue';
import { useMessageContext } from '../provider.js';

const PRICE_LOCALE = 'es-CO';

const { contentAttributes } = useMessageContext();
const { t } = useI18n();

const order = computed(() => contentAttributes.value?.order ?? {});
const items = computed(() => order.value.productItems ?? []);
const currency = computed(() => items.value[0]?.currency ?? '');

const formatPrice = value =>
  `${currency.value} ${new Intl.NumberFormat(PRICE_LOCALE).format(value)}`;

const total = computed(() =>
  items.value.reduce((sum, item) => sum + item.quantity * item.itemPrice, 0)
);
</script>

<template>
  <BaseBubble
    class="px-4 py-3 min-w-64 max-w-sm"
    data-bubble-name="whatsapp-order"
  >
    <div class="flex items-center gap-2">
      <span
        class="flex items-center justify-center rounded-lg size-7 bg-n-solid-blue"
      >
        <Icon icon="i-lucide-shopping-cart" class="size-4 text-n-blue-11" />
      </span>
      <div class="flex flex-col">
        <span class="font-medium">{{
          t('CONVERSATION.WHATSAPP_ORDER.TITLE')
        }}</span>
        <span class="text-xs text-n-slate-11">
          {{ t('CONVERSATION.WHATSAPP_ORDER.PRODUCTS', items.length) }}
        </span>
      </div>
    </div>
    <ul class="mt-3 rounded-lg bg-n-solid-2 divide-y divide-n-weak px-3">
      <li
        v-for="item in items"
        :key="item.productRetailerId"
        class="flex items-center gap-2 py-2 text-sm"
      >
        <span
          class="px-1.5 text-xs font-medium rounded-md bg-n-alpha-2 text-n-slate-11"
        >
          {{ `${item.quantity}×` }}
        </span>
        <span class="flex-1 font-mono text-xs break-all">
          {{ item.productRetailerId }}
        </span>
        <span class="font-medium whitespace-nowrap">
          {{ formatPrice(item.itemPrice) }}
        </span>
      </li>
    </ul>
    <div class="flex justify-between mt-2 text-sm">
      <span class="text-n-slate-11">
        {{ t('CONVERSATION.WHATSAPP_ORDER.TOTAL') }}
      </span>
      <span class="font-medium">{{ formatPrice(total) }}</span>
    </div>
    <div
      v-if="order.text"
      class="px-3 py-2 mt-3 text-sm rounded-lg bg-n-solid-2"
    >
      <div class="text-xs text-n-slate-11">
        {{ t('CONVERSATION.WHATSAPP_ORDER.NOTE') }}
      </div>
      <div class="whitespace-pre-wrap break-words">{{ order.text }}</div>
    </div>
  </BaseBubble>
</template>
