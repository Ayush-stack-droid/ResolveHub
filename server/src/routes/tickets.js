import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as controller from '../controllers/tickets.js';
export function ticketRoutes(secret) {
  const router = Router();
  router.use(authenticate(secret));
  router.get('/stats', controller.stats);
  router.route('/').get(controller.listTickets).post(controller.createTicket);
  router
    .route('/:id')
    .get(controller.getTicket)
    .patch(controller.updateTicket)
    .delete(controller.deleteTicket);
  router.post('/:id/comments', controller.addComment);
  return router;
}
