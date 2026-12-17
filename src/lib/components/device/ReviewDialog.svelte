<!--
	The review before a write the device can't hold exactly (`devicePeqService.review`), wherever
	the write was asked for: the device card's Write, or the device bar's Write or Review. Mounted
	once in the shell: a write can be asked for from any screen.
-->
<script lang="ts">
	import { devicePeqService } from '#lib/services/device-peq-service.svelte.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import PushDialog from './PushDialog.svelte';
</script>

<PushDialog
	bind:open={
		() => devicePeqService.review !== null, (open) => !open && devicePeqService.confirmReview(false)
	}
	plan={devicePeqService.review}
	deviceName={devicePeqStore.deviceName ?? ''}
	onConfirm={() => devicePeqService.confirmReview(true)}
/>
