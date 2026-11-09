<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRouter } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { useInvites } from '../composables/useInvites.ts';
import { InvitesMessageKey } from '../enums/invites-message-key.ts';
import { InvitesStatus } from '../enums/invites-status.ts';
import InviteRow from './InviteRow.vue';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const invites = useInvites({ onNavigate: (path) => void router.replace(path) });
const { status, copiedCode, messageKey, canShare } = invites;

const origin = window.location.origin;

onMounted(invites.load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 :id="headingId" class="text-xl font-semibold">{{ t('invites.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('invites.intro') }}</p>
    <p
      v-if="status === InvitesStatus.Loading"
      role="status"
      class="text-base text-text-muted"
      data-testid="invites-loading"
    >
      {{ t('invites.loading') }}
    </p>
    <div
      v-else-if="status === InvitesStatus.Failed"
      class="flex flex-col gap-2"
      data-testid="invites-failed"
    >
      <p role="alert" class="text-base text-text">{{ t('invites.loadFailed') }}</p>
      <Button :variant="ButtonVariant.Secondary" @click="invites.load">
        {{ t('invites.retry') }}
      </Button>
    </div>
    <p
      v-else-if="status === InvitesStatus.NotYet"
      class="text-base text-text"
      data-testid="invites-not-yet"
    >
      {{ t('invites.notYet') }}
    </p>
    <Card v-else :as="CardElement.Section" :labelled-by="headingId" data-testid="invites-list">
      <ul class="flex flex-col gap-4" :aria-label="t('invites.codes.label')">
        <InviteRow
          v-for="invite in invites.invites.value"
          :key="invite.code"
          :invite="invite"
          :can-share="canShare"
          :copied="copiedCode === invite.code"
          @copy="invites.copy(invite.code)"
          @share="
            invites.share({
              title: t('invites.shareTitle'),
              text: t('invites.shareText', { code: invite.code }),
              url: origin,
            })
          "
        />
      </ul>
      <p
        v-if="messageKey === InvitesMessageKey.CopyFailed"
        role="alert"
        class="mt-4 text-base text-text"
        data-testid="invites-message"
      >
        {{ t(messageKey) }}
      </p>
      <p v-else-if="messageKey === InvitesMessageKey.Copied" role="status" class="sr-only">
        {{ t(messageKey) }}
      </p>
    </Card>
    <RouterLink
      :to="RoutePath.Settings"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.back') }}
    </RouterLink>
  </section>
</template>
