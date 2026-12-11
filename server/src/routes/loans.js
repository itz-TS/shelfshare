import { Router } from 'express';
import { listLoans, returnLoan, stats } from '../controllers/loanController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam, listLoansQuery } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);

router.get('/', validate(listLoansQuery, 'query'), listLoans);
router.get('/stats', stats);
router.post('/:id/return', validate(idParam, 'params'), returnLoan);

export default router;
