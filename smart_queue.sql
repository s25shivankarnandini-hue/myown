USE smart_queue;
SELECT * FROM tokens;
SELECT * FROM current_token;
SELECT status, COUNT(*) AS total FROM tokens
GROUP BY status;
SELECT * FROM smart_queue.tokens;
SELECT COUNT(*) AS total FROM
smart_queue.tokens;
SELECT * FROM smart_queue.tokens;
SELECT * FROM smart_queue.tokens;