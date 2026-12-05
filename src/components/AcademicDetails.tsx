import { readAcademicDetails, type AcademicRecord } from '@/lib/academic-details';

export default function AcademicDetails({ request }: { request: AcademicRecord }) {
    const details = readAcademicDetails(request);
    return (
        <>
            <div className="detail-item">
                <span className="detail-label">Niveau scolaire</span>
                <span className="detail-value">{details.schoolLevel || 'Non renseigné'}</span>
            </div>
            <div className="detail-item detail-item-full">
                <span className="detail-label">Matières à travailler</span>
                <span className="detail-value" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{details.subjects || 'Non renseignées'}</span>
            </div>
            {details.notes && (
                <div className="detail-item detail-item-full">
                    <span className="detail-label">Précisions sur la demande</span>
                    <span className="detail-value" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{details.notes}</span>
                </div>
            )}
        </>
    );
}
