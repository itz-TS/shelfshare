import { Router } from 'express';
import * as items from '../controllers/itemController.js';
import { borrowItem } from '../controllers/loanController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  idParam,
  createItemSchema,
  updateItemSchema,
  listItemsQuery,
  borrowSchema,
} from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);

router
  .route('/')
  .get(validate(listItemsQuery, 'query'), items.listItems)
  .post(validate(createItemSchema), items.createItem);

router
  .route('/:id')
  .all(validate(idParam, 'params'))
  .get(items.getItem)
  .patch(validate(updateItemSchema), items.updateItem)
  .delete(items.deleteItem);

router.get('/:id/history', validate(idParam, 'params'), items.itemHistory);
router.post('/:id/borrow', validate(idParam, 'params'), validate(borrowSchema), borrowItem);

export default router;
