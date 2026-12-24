package com.project.casino.service;

import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExternalGameStatsService {
    private static final Logger LOG = LoggerFactory.getLogger(ExternalGameStatsService.class);

    private static final String INSERT_SQL =
            "INSERT INTO external_game_results"
                    + " (event_id, user_id, game_code, variant, wagered, payout)"
                    + " VALUES (?, ?, ?, ?, ?, ?)";

    private final JdbcTemplate jdbc;
    private final RankService ranks;

    public ExternalGameStatsService(DataSource dataSource, RankService ranks) {
        this.jdbc = new JdbcTemplate(dataSource);
        this.ranks = ranks;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public boolean record(String eventId, long userId, String gameCode, String variant, long wagered, long payout) {
        try {
            int updated = jdbc.update(INSERT_SQL, eventId, userId, gameCode, variant, wagered, payout);
            if (updated <= 0) {
                return false;
            }
        } catch (DuplicateKeyException duplicate) {
            return false;
        } catch (DataAccessException ex) {
            LOG.warn("Failed to record external game result. eventId={}, userId={}, gameCode={}",
                    eventId, userId, gameCode, ex);
            return false;
        }

        ranks.recordGameStat(userId, gameCode, wagered, payout, payout > wagered);
        return true;
    }
}