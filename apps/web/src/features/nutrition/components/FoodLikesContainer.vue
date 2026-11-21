<script setup lang="ts">
import { MAX_LIKED_FOODS } from '@stamina/domain';
import { Button, ButtonType, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRouter } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { useFoodLikes } from '../composables/useFoodLikes.ts';
import { FoodLikesStatus } from '../enums/food-likes-status.ts';
import DislikeField from './DislikeField.vue';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const flow = useFoodLikes({ onNavigate: (path) => void router.replace(path) });
const { status, likes, text, messageKey, saving, editable } = flow;

onMounted(flow.load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 :id="headingId" class="text-xl font-semibold">{{ t('settings.foodLikes.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('settings.foodLikes.intro') }}</p>
    <p
      v-if="status === FoodLikesStatus.Loading"
      role="status"
      class="text-base text-text-muted"
      data-testid="food-loading"
    >
      {{ t('settings.foodLikes.loading') }}
    </p>
    <div
      v-else-if="status === FoodLikesStatus.LoadFailed"
      class="flex flex-col gap-2"
      data-testid="food-failed"
    >
      <p role="alert" class="text-base text-text">{{ t('settings.foodLikes.loadFailed') }}</p>
      <Button :variant="ButtonVariant.Secondary" @click="flow.load">
        {{ t('settings.foodLikes.retry') }}
      </Button>
    </div>
    <p
      v-else-if="status === FoodLikesStatus.Locked"
      class="text-base text-text"
      data-testid="food-locked"
    >
      {{ t('settings.foodLikes.locked') }}
      <RouterLink :to="RoutePath.Meals" class="font-medium text-accent underline">
        {{ t('settings.foodLikes.openMeals') }}
      </RouterLink>
    </p>
    <p
      v-else-if="status === FoodLikesStatus.Off"
      class="text-base text-text"
      data-testid="food-off"
    >
      {{ t('settings.foodLikes.off') }}
    </p>
    <Card v-else-if="editable" :as="CardElement.Section" :labelled-by="headingId">
      <form class="flex flex-col gap-4" novalidate @submit.prevent="flow.save">
        <DislikeField
          v-model="text"
          :dislikes="likes"
          :max="MAX_LIKED_FOODS"
          key-prefix="settings.foodLikes.field"
          @add="flow.add"
          @remove="flow.remove"
        />
        <p v-if="messageKey" role="alert" class="text-base text-text" data-testid="food-message">
          {{ t(messageKey) }}
        </p>
        <p
          v-else-if="status === FoodLikesStatus.Saved"
          role="status"
          class="text-base text-text"
          data-testid="food-saved"
        >
          {{ t('settings.foodLikes.saved') }}
        </p>
        <Button :type="ButtonType.Submit" :disabled="saving" data-testid="food-save">
          {{ t('settings.foodLikes.save') }}
        </Button>
      </form>
    </Card>
    <RouterLink
      :to="RoutePath.Settings"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.back') }}
    </RouterLink>
  </section>
</template>
