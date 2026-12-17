package com.project.casino.mapper;

import java.util.List;
import java.util.Map;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import com.project.casino.dto.ChipTransactionDto;

public interface ChipMapper {
    int addChipBalance(@Param("userId") Long userId, @Param("amount") Long amount);

    int subtractChipBalance(@Param("userId") Long userId, @Param("amount") Long amount);

    int insertChipTransaction(ChipTransactionDto tx);

    List<ChipTransactionDto> findTransactionsByUserId(@Param("userId") Long userId);

    @Select("SELECT tx_id AS txId, user_id AS userId, amount, memo FROM chip_transactions "
            + "WHERE tx_id = #{id} AND ref_type = 'DICE_STAKE' FOR UPDATE")
    ChipTransactionDto lockDiceStake(@Param("id") long id);

    @Select("SELECT tx_id FROM chip_transactions WHERE ref_type = 'DICE_SETTLEMENT' AND ref_id = #{id} LIMIT 1 FOR UPDATE")
    Long findDiceSettlement(@Param("id") long id);

    @Select("SELECT stake.tx_id FROM chip_transactions stake WHERE stake.ref_type = 'DICE_STAKE' "
            + "AND NOT EXISTS (SELECT 1 FROM chip_transactions settled "
            + "WHERE settled.ref_type = 'DICE_SETTLEMENT' AND settled.ref_id = stake.tx_id) ORDER BY stake.tx_id")
    List<Long> findOpenDiceStakes();

    int countTodayDailyBonus(@Param("userId") Long userId);

    int countTodayCharge(@Param("userId") Long userId);

    long sumTodayExchange(@Param("userId") Long userId);
    
    Map<String, Object> selectTodayMissionStats(@Param("userId") Long userId);

    int countTodayClaimedMission(@Param("userId") Long userId, @Param("missionCode") String missionCode);
}